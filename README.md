# Do Kyoto's cherry trees bloom earlier?

Final project for **Probability for AI**, a free online course from Stanford.

![Do Kyoto's cherries bloom earlier? A chart of 1,200 years of bloom dates, with the last 30 years in pink](thumbnail.png)

Kyoto's cherry trees have had their peak-bloom day written down for more than 1,200 years. This project asks: **has peak bloom moved earlier, and by how many days per decade?** It answers with a small probability model, a locked test set, and an interactive website built with React.

## What I found

- **Model:** each year's bloom day is a Normal (bell curve) whose center moves in a straight line with the year, `a + b × (year − 1900)`, with spread `σ`. The reference model is the same story with no trend (`b = 0`).
- **Training (812 to 1996, 808 years):** one straight line over the whole record comes out almost flat (`b ≈ −0.001` days per decade). Its score ties the no-trend reference (−1144.53 for both).
- **Locked test set (the last 30 years, 1997 to 2026), opened once:** the two models tie again (−56.89 and −57.00). Only 9 of 30 years fell inside the model's 80% range (about 24 expected), so the model is **overconfident**. All 30 years bloomed earlier than the line's center, on average about April 4 instead of April 15.
- **Reading:** the trend exists, but this model does not capture it. The record is flat for centuries and drops only recently, so the starting year chosen for the line is what fails. I did not try a line that starts later (for example in 1900), because I had already opened the test set.
- **My guess before looking:** April, between March and April. It held up.

![Training years: blue dots for each year and a flat straight line](docs/preview-training.png)

![Test years: blue dots fall below the model's predicted center and 80% range](docs/preview-test.png)

## Data

Day of the year with peak cherry tree blossom in Kyoto, Japan, from 812 to 2026, from [Our World in Data](https://ourworldindata.org/grapher/date-of-the-peak-cherry-tree-blossom-in-kyoto), based on records collected by Yasuyuki Aono and colleagues (Osaka Prefecture University). License: CC BY. Years with no record were left out. See `SOURCES.md`.

- `app/kyoto_train.json`: the 808 training years (before 1997).
- `app/kyoto_test.json`: the locked test set (1997 to 2026).

## Run it

You need Node.js.

```bash
npm install
npm run dev
```

Open the link it prints. To check the website against the course rules:

```bash
node tools/check.mjs
```

## What's in here

| Path | What it is |
| --- | --- |
| `app/App.tsx` | The website: charts, model, scores, test results and conclusions. |
| `app/kyoto_train.json`, `app/kyoto_test.json` | The data, split before looking closely. |
| `thumbnail.png` | The project thumbnail. |
| `docs/` | Screenshots for this README. |
| `video/MY-VIDEO-SCRIPT.md` | Script for the 60-second video. |
| `SOURCES.md` | Where the data came from and its license. |
| `AI-NOTES.md` | What the AI did, and what I did or decided. |
| `AGENTS.md`, `tools/`, `dev/`, `vite.config.js`, `index.html` | From the course's starter bundle: rules for AI agents, the website checker and the local preview. |

## How I used AI

I used Claude (Anthropic) as a coding and writing assistant. I chose the question, my guess, the model, the test set, the line's starting year and how to read the results. Claude prepared the data, wrote the website code, drew the thumbnail and drafted the texts. The full list is in `AI-NOTES.md`.

## Limits and next step

One straight line from the year 812 is a poor description of this record. The next step would be to start the line later, for example in 1900, and compare it with the no-trend model on years it has not seen.
