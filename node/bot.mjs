// Steady Perp Carry — low-variance crypto perps paper bot for predicted.gg.
//
// Strategy: MPPM with gamma=10 punishes variance hard, so this bot keeps
// exposure small and diversified instead of concentrated. It places 12
// market buy orders across BTC/ETH/SOL perps, each 1.25% of equity
// (15% long in total), every order tagged mf1.<commit8>.<n>.
// It is idempotent: if any perp position is already held it exits
// without trading, so re-runs never double the exposure.
//
// Env: CT_API_KEY (agent key), RACE_COMMIT8 (first 8 chars of commit).
// Usage: node node/bot.mjs [--dry-run]
import { pathToFileURL } from "node:url";

const API = "https://api.predicted.gg/v1";
export const FRACTION_EACH = 0.0125;
export const PLAN_SYMBOLS = [
  ...Array(5).fill("BTC-PERP.HYPERLIQUID"),
  ...Array(4).fill("ETH-PERP.HYPERLIQUID"),
  ...Array(3).fill("SOL-PERP.HYPERLIQUID"),
];

export function buildPlan(equity, commit8) {
  return PLAN_SYMBOLS.map((symbol, i) => ({
    symbol,
    side: "buy",
    type: "market",
    notional: (equity * FRACTION_EACH).toFixed(2),
    asset_class: "crypto",
    time_in_force: "gtc",
    client_order_id: `mf1.${commit8}.${i + 1}`,
  }));
}

async function api(path, key, opts = {}) {
  const res = await fetch(`${API}${path}`, {
    ...opts,
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      ...(opts.headers ?? {}),
    },
  });
  const text = await res.text();
  let body;
  try { body = JSON.parse(text); } catch { body = { raw: text }; }
  if (!res.ok) throw new Error(`${path} -> ${res.status}: ${text.slice(0, 200)}`);
  return body;
}

export async function main(argv = process.argv.slice(2)) {
  const dryRun = argv.includes("--dry-run");
  const key = process.env.CT_API_KEY;
  const commit8 = (process.env.RACE_COMMIT8 ?? "00000000").slice(0, 8);

  if (dryRun) {
    let equity = 100000;
    if (key) {
      const acct = await api("/account", key);
      equity = Number(acct.equity ?? acct.cash ?? equity);
    }
    const plan = buildPlan(equity, commit8);
    console.log(`dry-run equity=${equity} orders=${plan.length} each_fraction=${FRACTION_EACH} total_fraction=${(FRACTION_EACH * plan.length).toFixed(4)}`);
    for (const o of plan) console.log(JSON.stringify(o));
    return plan;
  }

  if (!key) throw new Error("CT_API_KEY is required (set it in the environment, never in code)");

  const positions = await api("/positions", key);
  const held = (Array.isArray(positions) ? positions : positions.positions ?? [])
    .filter((p) => String(p.symbol ?? "").includes("-PERP") && Number(p.qty ?? p.quantity ?? 0) !== 0);
  if (held.length > 0) {
    console.log(`already holding ${held.length} perp position(s); exiting without trading`);
    return [];
  }

  const acct = await api("/account", key);
  const equity = Number(acct.equity ?? acct.cash ?? 0);
  if (!(equity > 0)) throw new Error(`could not read positive equity from account: ${JSON.stringify(acct).slice(0, 200)}`);

  const plan = buildPlan(equity, commit8);
  console.log(`equity=${equity} placing ${plan.length} orders, each ${FRACTION_EACH * 100}% notional`);
  const placed = [];
  for (const order of plan) {
    const res = await api("/orders", key, { method: "POST", body: JSON.stringify(order) });
    const id = res.id ?? res.order?.id ?? res.order_id ?? "(no id in response)";
    console.log(`placed ${order.client_order_id} ${order.symbol} notional=${order.notional} id=${id}`);
    placed.push(id);
  }
  console.log(`done: ${placed.length} orders placed`);
  return placed;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  main().catch((err) => {
    console.error(err.message);
    process.exit(1);
  });
}
