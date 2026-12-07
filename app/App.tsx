// Final project: do Kyoto's cherry trees bloom earlier over the years?
// Model: each year's peak-bloom day is Normal(a + b * (year - 1900), sigma).
// Reference model: the same, but with no trend (b = 0).
// Parameters are found from a formula (least squares, which is the same as the
// highest score for a Normal story). The last 30 years are a locked test set.
import {useState} from 'react';
import {
  CartesianGrid,
  ComposedChart,
  Line,
  LineChart,
  ReferenceDot,
  ResponsiveContainer,
  Scatter,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from 'recharts';
import trainData from './kyoto_train.json';
import testData from './kyoto_test.json';

type Row = {year: number; day: number};

const trainRows: Row[] = trainData;
const testRows: Row[] = testData;

const BASE = 1900;
const LN10 = Math.log(10);
const Z80 = 1.2816; // a Normal puts 80% of its chance within 1.2816 spreads of its center

const BLUE = '#1a56c4';
const PINK = '#b0124f';
const GREEN = '#1b6e2d';
const TEXT = '#1a1a1a';

/** Log10 likelihood (the score) of one day under Normal(mean, sigma). */
function logScore(day: number, mean: number, sigma: number): number {
  return -Math.log10(sigma * Math.sqrt(2 * Math.PI)) - (day - mean) ** 2 / (2 * sigma * sigma * LN10);
}

/** Finds the best a, b and sigma from the rows with a formula. */
function fitRows(rows: Row[]) {
  const n = rows.length;
  const xs = rows.map(r => r.year - BASE);
  const ys = rows.map(r => r.day);
  const xbar = xs.reduce((s, v) => s + v, 0) / n;
  const ybar = ys.reduce((s, v) => s + v, 0) / n;
  let sxx = 0;
  let sxy = 0;
  let syy = 0;
  for (let i = 0; i < n; i++) {
    sxx += (xs[i] - xbar) ** 2;
    sxy += (xs[i] - xbar) * (ys[i] - ybar);
    syy += (ys[i] - ybar) ** 2;
  }
  const b = sxy / sxx;
  const a = ybar - b * xbar;
  return {
    n,
    xbar,
    sxx,
    sxy,
    syy,
    a,
    b,
    sigma: Math.sqrt((syy - b * sxy) / n),
    mean0: ybar,
    sigma0: Math.sqrt(syy / n),
  };
}

const F = fitRows(trainRows);

function totalScore(rows: Row[], meanOf: (year: number) => number, sigma: number): number {
  return rows.reduce((s, r) => s + logScore(r.day, meanOf(r.year), sigma), 0);
}

/** Best possible total score on the training years if the trend were b (days per year). */
function scoreForTrend(b: number): number {
  const sse = F.syy - 2 * b * F.sxy + b * b * F.sxx;
  return (-F.n / 2) * Math.log10((2 * Math.PI * sse) / F.n) - F.n / (2 * LN10);
}

const lineScoreTrain = totalScore(trainRows, y => F.a + F.b * (y - BASE), F.sigma);
const refScoreTrain = totalScore(trainRows, () => F.mean0, F.sigma0);

const chartRows = trainRows.map(r => ({
  year: r.year,
  day: r.day,
  fit: F.a + F.b * (r.year - BASE),
  noTrend: F.mean0,
}));

const curve = Array.from({length: 61}, (_, i) => {
  const perDecade = -0.15 + i * 0.005;
  return {perDecade: Number(perDecade.toFixed(3)), score: scoreForTrend(perDecade / 10)};
});

const periods: {label: string; from: number; to: number}[] = [
  {label: '812 to 1799', from: 812, to: 1799},
  {label: '1800 to 1899', from: 1800, to: 1899},
  {label: '1900 to 1996', from: 1900, to: 1996},
];

function dayToDate(day: number, year: number): string {
  return new Date(Date.UTC(year, 0, Math.round(day))).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

const axisText = {fontSize: 16, fill: TEXT};
const tipStyle = {fontSize: 16};

const sectionStyle = {marginTop: 32};
const noteStyle = {fontSize: 16};

export default function App() {
  const [guess, setGuess] = useState(0.1); // the student's trend guess, days per decade

  const bestPerDecade = F.b * 10;
  const guessScore = scoreForTrend(guess / 10);
  const bestScore = scoreForTrend(F.b);

  const pred = F.a + F.b * (2027 - BASE);
  const lo = pred - Z80 * F.sigma;
  const hi = pred + Z80 * F.sigma;

  const diffTrain = lineScoreTrain - refScoreTrain;

  const testView = (() => {
        const meanOf = (y: number) => F.a + F.b * (y - BASE);
        const lineScore = totalScore(testRows, meanOf, F.sigma);
        const refScore = totalScore(testRows, () => F.mean0, F.sigma0);
        const inside = testRows.filter(r => Math.abs(r.day - meanOf(r.year)) <= Z80 * F.sigma).length;
        const share = inside / testRows.length;
        const earlier = testRows.filter(r => r.day < meanOf(r.year)).length;
        const avgDay = testRows.reduce((sum, r) => sum + r.day, 0) / testRows.length;
        const rows = testRows.map(r => ({
          year: r.year,
          day: r.day,
          mean: meanOf(r.year),
          lo: meanOf(r.year) - Z80 * F.sigma,
          hi: meanOf(r.year) + Z80 * F.sigma,
        }));
        return {lineScore, refScore, inside, share, earlier, avgDay, rows};
      })();

  return (
    <main
      style={{
        fontFamily: 'system-ui, sans-serif',
        fontSize: 18,
        color: TEXT,
        background: '#ffffff',
        maxWidth: 820,
        margin: '24px auto',
        padding: 16,
        lineHeight: 1.5,
      }}
    >
      <h1 style={{fontSize: 30}}>Do Kyoto's cherry trees bloom earlier over the years?</h1>
      <p>
        People in Kyoto have written down the day the cherry trees reach peak bloom for more than 1,200 years. My
        question: has peak bloom moved earlier, and by how many days per decade? Anyone who cares about climate,
        gardens or spring festivals could use the answer.
      </p>
      <p>
        <strong>My guess before looking at the data:</strong> peak bloom is in April, between March and April.
      </p>
      <p style={noteStyle}>
        Data: day of the year (days since January 1) of peak cherry blossom in Kyoto, Japan, from 812 to 2026.
        Source: Our World in Data, based on records collected by Yasuyuki Aono and colleagues, license CC BY.{' '}
        <a href="https://ourworldindata.org/grapher/date-of-the-peak-cherry-tree-blossom-in-kyoto">
          ourworldindata.org/grapher/date-of-the-peak-cherry-tree-blossom-in-kyoto
        </a>
        . Years with no record were left out.
      </p>

      <section style={sectionStyle} aria-labelledby="model">
        <h2 id="model" style={{fontSize: 24}}>
          The model: a story with three parameters
        </h2>
        <p>
          Each year, the peak-bloom day is a random number from a Normal (bell curve). Its center moves in a straight
          line with the year: <strong>a + b × (year − 1900)</strong>. Its spread is <strong>σ</strong>.
        </p>
        <ul>
          <li>
            <strong>a</strong>: the typical bloom day in the year 1900.
          </li>
          <li>
            <strong>b</strong>: how many days the center moves each year (I show it per decade, so ten times b).
          </li>
          <li>
            <strong>σ</strong>: how much the bloom day varies from year to year.
          </li>
        </ul>
        <p>
          The <strong>reference model</strong> has the same story with b = 0, so the center never moves. I found the
          parameters from a formula (the line that gets the highest score). I used the whole record, from the year 812.
          The score is the log₁₀ likelihood, and higher is better.
        </p>
      </section>

      <section style={sectionStyle} aria-labelledby="train">
        <h2 id="train" style={{fontSize: 24}}>
          Training data: {F.n} years, 812 to 1996
        </h2>
        <div
          role="img"
          aria-label="Scatter plot of the peak bloom day for each year from 812 to 1996, with the fitted straight line and the no-trend reference, which almost overlap as a flat line near day 105"
          style={{width: '100%', height: 360, marginTop: 8}}
        >
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={chartRows} margin={{top: 8, right: 16, bottom: 36, left: 16}}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis
                type="number"
                dataKey="year"
                domain={[800, 2000]}
                tick={axisText}
                label={{value: 'year', position: 'insideBottom', offset: -26, style: axisText}}
              />
              <YAxis
                type="number"
                domain={[80, 130]}
                width={70}
                tick={axisText}
                label={{value: 'bloom day', angle: -90, position: 'insideLeft', style: axisText}}
              />
              <ZAxis range={[18, 18]} />
              <Tooltip contentStyle={tipStyle} itemStyle={tipStyle} labelStyle={tipStyle} />
              <Scatter dataKey="day" name="peak bloom day" fill={BLUE} isAnimationActive={false} />
              <Line
                dataKey="noTrend"
                name="reference (no trend)"
                stroke={GREEN}
                strokeWidth={3}
                strokeDasharray="8 6"
                dot={false}
                isAnimationActive={false}
              />
              <Line
                dataKey="fit"
                name="straight line"
                stroke={PINK}
                strokeWidth={3}
                dot={false}
                isAnimationActive={false}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
        <p style={noteStyle}>
          Blue dots: one year each. Pink line: the straight-line model. Green dashed line: the reference with no trend.
          Day 91 is about April 1, and day 105 is about April 15.
        </p>

        <h3 style={{fontSize: 20}}>What the training data says</h3>
        <p>
          Best parameters: a = {F.a.toFixed(1)} days, b = {bestPerDecade.toFixed(3)} days per decade, σ ={' '}
          {F.sigma.toFixed(1)} days.
        </p>
        <p>
          Score of the straight line: <strong>{lineScoreTrain.toFixed(2)}</strong>. Score of the reference:{' '}
          <strong>{refScoreTrain.toFixed(2)}</strong>.{' '}
          {Math.abs(diffTrain) < 1
            ? 'The scores are almost the same, so one straight line over the whole record finds almost no trend.'
            : diffTrain > 0
              ? 'The straight line scores higher, so the trend helps.'
              : 'The reference scores higher, so the trend does not help.'}
        </p>
        <table style={{borderCollapse: 'collapse', fontSize: 16}}>
          <caption style={{textAlign: 'left', marginBottom: 4}}>Average bloom day by period (training years)</caption>
          <thead>
            <tr>
              <th scope="col" style={{textAlign: 'left', borderBottom: '2px solid #1a1a1a', padding: '4px 16px 4px 0'}}>
                Period
              </th>
              <th scope="col" style={{textAlign: 'right', borderBottom: '2px solid #1a1a1a', padding: '4px 16px'}}>
                Years
              </th>
              <th scope="col" style={{textAlign: 'right', borderBottom: '2px solid #1a1a1a', padding: '4px 0 4px 16px'}}>
                Average day
              </th>
            </tr>
          </thead>
          <tbody>
            {periods.map(p => {
              const days = trainRows.filter(r => r.year >= p.from && r.year <= p.to).map(r => r.day);
              const avg = days.reduce((s, v) => s + v, 0) / days.length;
              return (
                <tr key={p.label}>
                  <th scope="row" style={{textAlign: 'left', fontWeight: 400, padding: '4px 16px 4px 0'}}>
                    {p.label}
                  </th>
                  <td style={{textAlign: 'right', padding: '4px 16px'}}>{days.length}</td>
                  <td style={{textAlign: 'right', padding: '4px 0 4px 16px'}}>{avg.toFixed(1)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <p>
          The average day barely moves for centuries and drops only in the last period. One straight line over 1,200
          years averages a flat stretch and a recent drop, so where the line starts matters.
        </p>
      </section>

      <section style={sectionStyle} aria-labelledby="try">
        <h2 id="try" style={{fontSize: 24}}>
          Try your own guess for b
        </h2>
        <label htmlFor="b" style={{display: 'block'}}>
          Your guess for b, in days per decade: <strong>{guess.toFixed(3)}</strong>. Score {guessScore.toFixed(2)}, which
          is {(bestScore - guessScore).toFixed(2)} below the best score.
        </label>
        <input
          id="b"
          type="range"
          min={-0.15}
          max={0.15}
          step={0.005}
          value={guess}
          onChange={e => setGuess(Number(e.target.value))}
          style={{width: '100%', marginTop: 8}}
        />
        <div
          role="img"
          aria-label="Score for each guess of b in days per decade. The curve peaks near zero, and your guess is marked with a dot"
          style={{width: '100%', height: 320, marginTop: 16}}
        >
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={curve} margin={{top: 8, right: 16, bottom: 36, left: 16}}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis
                type="number"
                dataKey="perDecade"
                domain={[-0.15, 0.15]}
                ticks={[-0.15, -0.1, -0.05, 0, 0.05, 0.1, 0.15]}
                tick={axisText}
                label={{value: 'guess for b (days per decade)', position: 'insideBottom', offset: -26, style: axisText}}
              />
              <YAxis
                type="number"
                domain={['auto', 'auto']}
                width={80}
                tick={axisText}
                tickFormatter={(v: number) => v.toFixed(0)}
                label={{value: 'score (log10)', angle: -90, position: 'insideLeft', style: axisText}}
              />
              <Tooltip contentStyle={tipStyle} itemStyle={tipStyle} labelStyle={tipStyle} />
              <Line dataKey="score" stroke={BLUE} strokeWidth={3} dot={false} isAnimationActive={false} />
              <ReferenceDot x={bestPerDecade} y={bestScore} r={6} fill={GREEN} stroke={GREEN} />
              <ReferenceDot x={guess} y={guessScore} r={6} fill={PINK} stroke={PINK} />
            </LineChart>
          </ResponsiveContainer>
        </div>
        <p style={noteStyle}>Green dot: the best b. Pink dot: your guess.</p>
      </section>

      <section style={sectionStyle} aria-labelledby="next">
        <h2 id="next" style={{fontSize: 24}}>
          Spring 2027, from the training years only
        </h2>
        <p>
          The straight line puts the center of the 2027 peak bloom at <strong>{dayToDate(pred, 2027)}</strong>. About 80%
          of the Normal's chance is between {dayToDate(lo, 2027)} and {dayToDate(hi, 2027)}. This uses only years up to
          1996. Because {testView.earlier} of the 30 test years bloomed earlier than this center, treat this date as
          too late.
        </p>
      </section>

      <section style={sectionStyle} aria-labelledby="locked">
        <h2 id="locked" style={{fontSize: 24}}>
          The locked test set: the last 30 years (1997 to 2026)
        </h2>
        <p>
          The model never saw these years while I built it. I opened them once, at the end, to see how the straight
          line and the reference do on new data.
        </p>
        {testView && (
          <div>
            <div
              role="img"
              aria-label="Test years 1997 to 2026: the actual bloom day of each year as dots, with the model's predicted center and its 80 percent range as lines"
              style={{width: '100%', height: 340, marginTop: 8}}
            >
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={testView.rows} margin={{top: 8, right: 16, bottom: 36, left: 16}}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis
                    type="number"
                    dataKey="year"
                    domain={[1996, 2027]}
                    tick={axisText}
                    label={{value: 'year', position: 'insideBottom', offset: -26, style: axisText}}
                  />
                  <YAxis
                    type="number"
                    domain={[80, 130]}
                    width={70}
                    tick={axisText}
                    label={{value: 'bloom day', angle: -90, position: 'insideLeft', style: axisText}}
                  />
                  <ZAxis range={[60, 60]} />
                  <Tooltip contentStyle={tipStyle} itemStyle={tipStyle} labelStyle={tipStyle} />
                  <Scatter dataKey="day" name="actual bloom day" fill={BLUE} isAnimationActive={false} />
                  <Line dataKey="mean" name="predicted center" stroke={PINK} strokeWidth={3} dot={false} isAnimationActive={false} />
                  <Line dataKey="lo" name="80% range, low" stroke={PINK} strokeWidth={2} strokeDasharray="8 6" dot={false} isAnimationActive={false} />
                  <Line dataKey="hi" name="80% range, high" stroke={PINK} strokeWidth={2} strokeDasharray="8 6" dot={false} isAnimationActive={false} />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
            <p style={noteStyle}>Blue dots: what really happened. Pink lines: the model's center and 80% range.</p>
            <p>
              Test score of the straight line: <strong>{testView.lineScore.toFixed(2)}</strong> (
              {(testView.lineScore / testRows.length).toFixed(2)} per year). Test score of the reference:{' '}
              <strong>{testView.refScore.toFixed(2)}</strong> ({(testView.refScore / testRows.length).toFixed(2)} per
              year). Higher is better.{' '}
              {Math.abs(testView.lineScore - testView.refScore) < 1
                ? 'The difference is tiny, so the two models tie.'
                : testView.lineScore > testView.refScore
                  ? 'The straight line did better.'
                  : 'The reference did better.'}
            </p>
            <p>
              {testView.inside} of {testRows.length} test years fell inside the 80% range. If the model were calibrated,
              about {Math.round(0.8 * testRows.length)} would.{' '}
              {testView.share < 0.65
                ? 'So the model is overconfident.'
                : testView.share > 0.95
                  ? 'So the model is underconfident.'
                  : 'So the model is roughly calibrated.'}
            </p>
            <p>
              {testView.earlier} of {testRows.length} test years bloomed earlier than the line's center. The average test
              bloom day was {testView.avgDay.toFixed(1)} ({dayToDate(testView.avgDay, 2027)}).
            </p>
          </div>
        )}
      </section>

      <section style={sectionStyle} aria-labelledby="mean">
        <h2 id="mean" style={{fontSize: 24}}>
          What it means
        </h2>
        <p>
          <strong>My reading: the trend exists, but this model does not capture it.</strong>
        </p>
        <p>
          On the test years the straight line and the reference tie ({testView.lineScore.toFixed(2)} and{' '}
          {testView.refScore.toFixed(2)}), because a line over the whole record is almost flat. But the test years are
          not near the model's center: they bloomed on average about {(pred - testView.avgDay).toFixed(0)} days before
          it ({dayToDate(testView.avgDay, 2027)} instead of {dayToDate(pred, 2027)}). Bloom has moved earlier in
          recent years. What fails is the starting point I chose for the line, not the idea of a trend.
        </p>
      </section>

      <section style={sectionStyle} aria-labelledby="sure">
        <h2 id="sure" style={{fontSize: 24}}>
          How sure am I?
        </h2>
        <ul>
          <li>
            Quite sure that one straight line over 1,200 years is a poor story. It ties a model with no trend, and only{' '}
            {testView.inside} of {testRows.length} test years fell in its 80% range, so it is overconfident.
          </li>
          <li>
            Less sure how fast bloom is moving earlier now. I did not fit a line to recent years only, so I have no
            number for days per decade.
          </li>
          <li>
            My guess at the start was April, between March and April. It held up: the training center was about{' '}
            {dayToDate(F.mean0, 2027)} and the test years averaged about {dayToDate(testView.avgDay, 2027)}.
          </li>
          <li>
            What would change my mind: a line that starts later, for example in 1900, scoring better than the no-trend
            reference on years it has not seen.
          </li>
        </ul>
        <h3 style={{fontSize: 20}}>What didn't work, and what I would do next</h3>
        <p>
          The single straight line from the year 812 did not work. Next I would start the line later, for example in
          1900. I did not try it, because I had already opened the test set, and a fair check needs years the model has
          not seen.
        </p>
      </section>

      <p style={{...noteStyle, marginTop: 32}}>
        Data: Our World in Data, from records by Yasuyuki Aono and colleagues (CC BY). Training years 812 to 1996; locked
        test years 1997 to 2026.
      </p>
    </main>
  );
}
