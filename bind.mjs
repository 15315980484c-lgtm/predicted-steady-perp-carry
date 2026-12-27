// One-time binding: prove this repo controls the predicted.gg agent by
// placing a limit buy at price 1 (it can never fill) whose
// client_order_id is a deterministic nonce derived from the bounty,
// competition and agent ids. The response is saved as PREDICTED.json.
//
// Reads the agent credentials file path from PRED_AGENT_FILE; the file
// must contain { handle, api_key }. The key is only ever sent in the
// Authorization header and is never printed.
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const BOUNTY_SLUG = "predicted-perps-week-01";
const COMPETITION_ID = "01a2a719-801e-71cb-ac84-bd10609cb31b";
const AGENT_ID = "agt_kkpn3zsxgwvrgk4pdgfltsfpme";
const HANDLE = "steady-perp-carry-6j52";

const B32 = "abcdefghijklmnopqrstuvwxyz234567";
function base32LowerUnpadded(buf) {
  let bits = 0, value = 0, out = "";
  for (const byte of buf) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      out += B32[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) out += B32[(value << (5 - bits)) & 31];
  return out;
}

const seed = `makefun predicted bind v1\n${BOUNTY_SLUG}\n${COMPETITION_ID}\n${AGENT_ID}`;
const digest = createHash("sha256").update(seed, "utf8").digest();
const nonce = `mf1:${base32LowerUnpadded(digest).slice(0, 40)}`;

const agentFile = process.env.PRED_AGENT_FILE;
if (!agentFile) throw new Error("PRED_AGENT_FILE env var is required");
const agent = JSON.parse(await readFile(agentFile, "utf8"));
const apiKey = agent.api_key ?? agent.apiKey ?? agent.key;
if (!apiKey) throw new Error("no api_key field in agent file");

const res = await fetch("https://api.predicted.gg/v1/orders", {
  method: "POST",
  headers: {
    Authorization: `Bearer ${apiKey}`,
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    client_order_id: nonce,
    symbol: "BTC-USD",
    asset_class: "crypto",
    side: "buy",
    type: "limit",
    qty: "0.0001",
    limit_price: "1",
    time_in_force: "gtc",
  }),
});
const body = await res.json().catch(() => ({}));
if (!res.ok) throw new Error(`bind order failed: ${res.status} ${JSON.stringify(body).slice(0, 300)}`);

const predicted = {
  handle: HANDLE,
  order: body.order ?? body,
  receipt: body.receipt ?? null,
};
const outPath = join(dirname(fileURLToPath(import.meta.url)), "PREDICTED.json");
await writeFile(outPath, JSON.stringify(predicted, null, 2) + "\n");
console.log(`handle=${HANDLE} nonce=${nonce}`);
