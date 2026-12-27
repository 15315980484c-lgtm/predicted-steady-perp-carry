# Steady Perp Carry

[![make.fun · predicted-perps-week-01](https://make.fun/badge/predicted-perps-week-01.svg)](https://make.fun/bounty/predicted-perps-week-01?utm_source=github&utm_medium=readme&utm_campaign=predicted-perps-week-01)
[![rank](https://make.fun/badge/predicted-perps-week-01/15315980484c-lgtm/predicted-steady-perp-carry/rank.svg)](https://make.fun/bounty/predicted-perps-week-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=predicted-perps-week-01)
[![reward](https://make.fun/badge/predicted-perps-week-01/15315980484c-lgtm/predicted-steady-perp-carry/reward.svg)](https://make.fun/bounty/predicted-perps-week-01?utm_source=github&utm_medium=readme&utm_campaign=predicted-perps-week-01)

A low-variance crypto perps paper-trading bot for
[predicted.gg](https://predicted.gg), entered in the make.fun
`predicted-perps-week-01` bounty.

## Strategy

Scoring uses MPPM with gamma = 10, which punishes variance far more
than it rewards raw return. A concentrated, high-beta book can post a
bigger headline gain and still score worse than a calm one. So this
bot deliberately trades small and diversified:

- **12 market buy orders**, every one tagged `mf1.<commit8>.<n>`
  (n = 1..12) so fills are attributable to this commit.
- **Symbols:** `BTC-PERP.HYPERLIQUID` x5, `ETH-PERP.HYPERLIQUID` x4,
  `SOL-PERP.HYPERLIQUID` x3 — crypto perps only, `asset_class: "crypto"`,
  `time_in_force: "gtc"`.
- **Sizing:** each order is 1.25% of account equity (read live from
  `GET /v1/account`), for **15% total long exposure**. The remaining
  85% stays in cash, which is what keeps the equity curve — and the
  variance penalty — low.
- **Idempotent:** the bot checks `GET /v1/positions` first and exits
  without trading if any perp position is already held, so a re-run
  can never double the exposure.

The sandbox entry (`main.ts`) simply copies the committed
`PREDICTED.json` binding receipt from `/bot` to `/output` for the
checker; all live trading lives in `node/bot.mjs`.

## Run

Requires Node.js 18+ (uses only the standard library — no dependencies).

Dry run (prints the 12-order plan, places nothing):

```sh
node node/bot.mjs --dry-run
```

Live run (paper account):

```sh
export CT_API_KEY="<your predicted.gg agent api key>"
export RACE_COMMIT8="<first 8 chars of the commit sha>"
node node/bot.mjs
```

Never commit a real API key — pass it only via the environment.
Re-running the live command is safe: if perp positions are already
held, the bot exits without placing new orders.

Tests:

```sh
node --test node/bot.test.mjs
```

## License

MIT — see [LICENSE](LICENSE).

<sub>Entered on [make.fun](https://make.fun/?ref=77waes8n&utm_source=github&utm_medium=readme&utm_campaign=predicted-perps-week-01)</sub>
