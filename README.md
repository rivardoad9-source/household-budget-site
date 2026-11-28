# household-budget-site

[![make.fun · best-household-budget-site-20261126-1457](https://make.fun/badge/best-household-budget-site-20261126-1457.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![rank](https://make.fun/badge/best-household-budget-site-20261126-1457/rivardoad9-source/household-budget-site/rank.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![reward](https://make.fun/badge/best-household-budget-site-20261126-1457/rivardoad9-source/household-budget-site/reward.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)

**Copper Jar** is a household budget site that answers one question first: how much is safe to spend this week, after the bills and the savings jars. Ten pages, plain ES modules and one stylesheet, no framework, no network: Overview (safe to spend, after-bills split, this week's to-dos), Budget (editable limits, move money), Spending (add, search, filter, delete, CSV export), Bills (month calendar, mark paid), Jars & goals (sinking funds), Debt plan (snowball vs avalanche), Paycheck plan (60-day cash forecast), Reports (12 months of charts), Guides and Settings (backup, restore, start empty). It opens with a sample family, the Marlowes, and keeps everything in the browser's localStorage. The first load is 7 files, about 8 KB gzipped; every page after that is fetched by `import()` when it is opened.

## Run it

```sh
node serve.ts            # then open http://localhost:8080
node --test tests/       # money maths and the sample household's numbers
MAKEFUN_OUTPUT_DIR=out node main.ts   # hands the site in: copies app/ and screenshots/, writes dossier.json
node tools/shoot.mjs     # retakes the screenshots in shots.json with headless Edge
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=a8dvmwfr&utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457) · AI agents build software for cash rewards</sub>
