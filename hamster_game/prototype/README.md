# Lucky Hamster playground

A local dummy-data prototype inspired by Pocket Hamster and Cream & Sage.

## Run

From this folder:

```powershell
node serve.cjs
```

Open http://127.0.0.1:19824/prototype/.

## Try it

- **Play:** spin the three reels (or press Space), collect seeds, and claim the seven demo gifts.
- **Rewards:** exchange seeds for a demo coupon, then simulate using it at the bakery.
- **Tasks:** complete four actions and claim extra spins.
- **My hamster:** name your baker, choose a sage/peach/lavender corner, refill spins, or reset everything.
- Sound is optional; toggle it in the header.

Starts with 240 seeds and 20 spins. Progress saves in localStorage under `lucky-hamster-prototype-v1`. Demo coupons have no real-world value. There is no Firebase connection.

The prototype reuses working bakery art from `../assets/` and includes its own generated transparent hamster. Keep it alongside the existing assets when moving it.

QA screenshots and the verification report are in `qa/`. `qa/check.cjs` uses this computer's installed Playwright dependency; adjust that import path if running elsewhere.
