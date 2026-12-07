# AI notes

## What I (the student) did or decided
- Chose the question: do Kyoto's cherry trees bloom earlier over the years, and how many days per decade? (idea from the course's project ideas)
- Chose the formulation: measure the trend (straight line with a Normal spread).
- Wrote my guess before looking at the data: peak bloom in April, between March and April.
- Chose the model: a straight line, date ~ Normal(a + b*(year - 1900), sigma), with a no-trend Normal as the reference.
- Chose the locked test set: the last 30 years of the record.
- Chose to fit the straight line on the whole record (from the year 812), to see whether the starting year matters.
- Downloaded the CSV from Our World in Data and uploaded it.

## What the AI (Claude) did
- Read the starter bundle's rules and explained them.
- Suggested options for the question, the model and the test set; I chose.
- Turned the CSV into two JSON files: kyoto_train.json (before 1997) and kyoto_test.json (1997 to 2026, not opened until the end).
- Filled in SOURCES.md.
- Wrote app/App.tsx: the data chart, the model with its parameters from a formula, the score of the line and of the no-trend reference, a slider for my own guess of b, the 2027 prediction from the training years, and a button to open the locked test set once.
- Tested the app in a browser (no errors, text at least 16 px). The test set was not opened.

## After the test set
- I (the student) opened the locked test set once. Results: the straight line scored -56.89 and the reference -57.00 (a tie), and 9 of 30 test years fell inside the 80% range (overconfident).
- I (the student) chose how to read the results: the trend exists, but this model does not capture it; the starting point I chose for the line is what fails.
- I (the student) chose a website instead of a PDF writeup.
- The AI wrote the "What it means" and "How sure am I?" sections of the page from my choice, and computed the descriptive numbers in them (all 30 test years bloomed earlier than the line's center; the average test bloom day was about April 4).
- The AI changed the page to show the test results without a button, because the test set was already opened.
- The AI drew the thumbnail (thumbnail/thumbnail.svg and .png) from my data, and wrote a first version of my video script. I will change the words so they sound like me.
