// Final project: do Kyoto's cherry trees bloom earlier over the years?
// Model: each year's peak-bloom day is Normal(a + b * (year - 1900), sigma).
// Reference model: the same, but with no trend (b = 0).
// Parameters are found from a formula (least squares, which is the same as the
// highest score for a Normal story). The last 30 years are a locked test set.
import {useState} from 'react';
import './App.css';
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

const PLUM = '#7a4a8a'; // actual data (dots)
const ROSE = '#b0124f'; // the straight-line model
const LEAF = '#1b6e2d'; // the no-trend reference
const TEXT = '#3a2630';
const GRID = '#ecd3dc';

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

const PETAL_ANGLES = [0, 72, 144, 216, 288];

/** One drawn cherry blossom (five petals), centered at x, y. */
function Blossom({x, y, s = 1, r = 0}: {x: number; y: number; s?: number; r?: number}) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}>
      {PETAL_ANGLES.map(a => (
        <ellipse key={a} cx="0" cy="-13" rx="9" ry="14" fill="#f8bcd0" stroke="#e07a9f" strokeWidth="1" transform={`rotate(${a})`} />
      ))}
      <circle r="5" fill="#fff0a6" />
      {PETAL_ANGLES.map(a => (
        <circle key={a} cx="0" cy="-8" r="1.6" fill="#c2185b" transform={`rotate(${a + 36})`} />
      ))}
    </g>
  );
}

/** Small blossom used beside the section titles. */
function BlossomIcon() {
  return (
    <svg className="icon" viewBox="-30 -30 60 60" aria-hidden="true">
      <title>Cherry blossom</title>
      <Blossom x={0} y={0} s={1} r={10} />
    </svg>
  );
}

/** A cherry blossom branch for the top of the page. */
function BranchArt() {
  return (
    <svg className="hero-art" viewBox="0 -24 420 354" role="img" aria-labelledby="branch-title">
      <title id="branch-title">Drawing of a cherry blossom branch</title>
      <g fill="none" stroke="#6b4538" strokeLinecap="round">
        <path d="M 420 24 C 330 44 250 92 192 152 S 72 262 8 300" strokeWidth="7" />
        <path d="M 330 52 C 318 28 304 12 286 8" strokeWidth="4" />
        <path d="M 262 90 C 258 140 236 170 204 186" strokeWidth="4" />
        <path d="M 150 196 C 132 166 108 148 78 142" strokeWidth="4" />
        <path d="M 92 250 C 84 280 66 296 40 304" strokeWidth="4" />
      </g>
      <circle cx="372" cy="46" r="6" fill="#ee7fa3" />
      <circle cx="236" cy="62" r="5" fill="#ee7fa3" />
      <circle cx="170" cy="150" r="5" fill="#ee7fa3" />
      <circle cx="60" cy="214" r="5" fill="#ee7fa3" />
      <Blossom x={332} y={54} s={1.25} r={8} />
      <Blossom x={286} y={14} s={0.95} r={24} />
      <Blossom x={300} y={96} s={0.8} r={-12} />
      <Blossom x={262} y={92} s={1.15} r={14} />
      <Blossom x={206} y={184} s={1.05} r={30} />
      <Blossom x={224} y={128} s={0.8} r={-18} />
      <Blossom x={152} y={196} s={1.25} r={6} />
      <Blossom x={78} y={142} s={1.05} r={18} />
      <Blossom x={118} y={170} s={0.8} r={-8} />
      <Blossom x={94} y={252} s={1.1} r={-14} />
      <Blossom x={42} y={304} s={0.95} r={20} />
    </svg>
  );
}

/** A row of blossoms for the bottom of the page. */
function FooterArt() {
  return (
    <svg className="footer-art" viewBox="0 0 360 64" role="img" aria-labelledby="row-title">
      <title id="row-title">A row of cherry blossoms</title>
      {[30, 105, 180, 255, 330].map((x, i) => (
        <Blossom key={x} x={x} y={32} s={i % 2 === 0 ? 0.9 : 0.7} r={i * 17} />
      ))}
    </svg>
  );
}

const PETALS = [
  {left: 6, dur: 11, delay: 2},
  {left: 16, dur: 14, delay: 9},
  {left: 28, dur: 12, delay: 5},
  {left: 41, dur: 15, delay: 11},
  {left: 55, dur: 10, delay: 1},
  {left: 66, dur: 13, delay: 7},
  {left: 78, dur: 16, delay: 3},
  {left: 90, dur: 12, delay: 8},
];

const STRIP_FROM = 80;
const STRIP_TO = 125;
const stripPct = (day: number) => `${((Math.min(Math.max(day, STRIP_FROM), STRIP_TO) - STRIP_FROM) / (STRIP_TO - STRIP_FROM)) * 100}%`;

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
    <div className="kyoto">
      <header className="hero">
        {PETALS.map(p => (
          <span
            key={p.left}
            className="petal"
            aria-hidden="true"
            style={{left: `${p.left}%`, animationDuration: `${p.dur}s`, animationDelay: `-${p.delay}s`}}
          />
        ))}
        <div className="hero-inner">
          <div className="hero-text">
            <p className="eyebrow">Probability for AI · Final project</p>
            <h1>Do Kyoto's cherry trees bloom earlier?</h1>
            <p>
              People in Kyoto have written down the day the cherry trees reach peak bloom for more than 1,200 years. My
              question: has peak bloom moved earlier, and by how many days per decade? Anyone who cares about climate,
              gardens or spring festivals could use the answer.
            </p>
            <p className="chip">
              <strong>My guess before looking at the data:</strong> April, between March and April.
            </p>
          </div>
          <BranchArt />
        </div>
      </header>

      <main className="page">
        <div className="stats" role="list" aria-label="Results at a glance">
          <div className="stat" role="listitem">
            <div className="stat-num">{bestPerDecade.toFixed(3)}</div>
            <div className="stat-label">
              days per decade: one straight line over the whole record, from the year 812, is almost flat
            </div>
          </div>
          <div className="stat" role="listitem">
            <div className="stat-num">
              {testView.inside} of {testRows.length}
            </div>
            <div className="stat-label">
              test years fell inside the model's 80% range (about {Math.round(0.8 * testRows.length)} expected), so it
              is overconfident
            </div>
          </div>
          <div className="stat" role="listitem">
            <div className="stat-num">
              {testView.earlier} of {testRows.length}
            </div>
            <div className="stat-label">
              test years bloomed earlier than the model's center: on average {dayToDate(testView.avgDay, 2027)}, not{' '}
              {dayToDate(pred, 2027)}
            </div>
          </div>
        </div>

        <p className="note" style={{marginTop: 24}}>
          Data: day of the year (days since January 1) of peak cherry blossom in Kyoto, Japan, from 812 to 2026. Source:
          Our World in Data, based on records collected by Yasuyuki Aono and colleagues, license CC BY.{' '}
          <a href="https://ourworldindata.org/grapher/date-of-the-peak-cherry-tree-blossom-in-kyoto">
            ourworldindata.org/grapher/date-of-the-peak-cherry-tree-blossom-in-kyoto
          </a>
          . Years with no record were left out.
        </p>

        <section className="card" aria-labelledby="model">
          <h2 id="model">
            <BlossomIcon />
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
            parameters from a formula (the line that gets the highest score). I used the whole record, from the year
            812. The score is the log₁₀ likelihood, and higher is better.
          </p>
        </section>

        <section className="card" aria-labelledby="train">
          <h2 id="train">
            <BlossomIcon />
            Training data: {F.n} years, 812 to 1996
          </h2>
          <div
            className="chart"
            role="img"
            aria-label="Scatter plot of the peak bloom day for each year from 812 to 1996, with the fitted straight line and the no-trend reference, which almost overlap as a flat line near day 105"
          >
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={chartRows} margin={{top: 8, right: 16, bottom: 36, left: 16}}>
                <CartesianGrid stroke={GRID} strokeDasharray="3 3" />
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
                <ZAxis range={[20, 20]} />
                <Tooltip contentStyle={tipStyle} itemStyle={tipStyle} labelStyle={tipStyle} />
                <Scatter dataKey="day" name="peak bloom day" fill={PLUM} isAnimationActive={false} />
                <Line
                  dataKey="noTrend"
                  name="reference (no trend)"
                  stroke={LEAF}
                  strokeWidth={3}
                  strokeDasharray="8 6"
                  dot={false}
                  isAnimationActive={false}
                />
                <Line dataKey="fit" name="straight line" stroke={ROSE} strokeWidth={3} dot={false} isAnimationActive={false} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
          <p className="note">
            Purple dots: one year each. Rose line: the straight-line model. Green dashed line: the reference with no
            trend. Day 91 is about April 1, and day 105 is about April 15.
          </p>

          <h3>What the training data says</h3>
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
          <table>
            <caption>Average bloom day by period (training years)</caption>
            <thead>
              <tr>
                <th scope="col" style={{textAlign: 'left'}}>
                  Period
                </th>
                <th scope="col" className="num">
                  Years
                </th>
                <th scope="col" className="num">
                  Average day
                </th>
              </tr>
            </thead>
            <tbody>
              {periods.map(p => {
                const days = trainRows.filter(r => r.year >= p.from && r.year <= p.to).map(r => r.day);
                const avg = days.reduce((sum, v) => sum + v, 0) / days.length;
                return (
                  <tr key={p.label}>
                    <th scope="row">{p.label}</th>
                    <td className="num">{days.length}</td>
                    <td className="num">{avg.toFixed(1)}</td>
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

        <section className="card" aria-labelledby="try">
          <h2 id="try">
            <BlossomIcon />
            Try your own guess for b
          </h2>
          <label htmlFor="b" style={{display: 'block'}}>
            Your guess for b, in days per decade: <strong>{guess.toFixed(3)}</strong>. Score {guessScore.toFixed(2)},
            which is {(bestScore - guessScore).toFixed(2)} below the best score.
          </label>
          <input
            id="b"
            type="range"
            min={-0.15}
            max={0.15}
            step={0.005}
            value={guess}
            onChange={e => setGuess(Number(e.target.value))}
          />
          <div
            className="chart"
            role="img"
            aria-label="Score for each guess of b in days per decade. The curve peaks near zero, and your guess is marked with a dot"
            style={{height: 320, marginTop: 16}}
          >
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={curve} margin={{top: 8, right: 16, bottom: 36, left: 16}}>
                <CartesianGrid stroke={GRID} strokeDasharray="3 3" />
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
                <Line dataKey="score" stroke={PLUM} strokeWidth={3} dot={false} isAnimationActive={false} />
                <ReferenceDot x={bestPerDecade} y={bestScore} r={7} fill={LEAF} stroke={LEAF} />
                <ReferenceDot x={guess} y={guessScore} r={7} fill={ROSE} stroke={ROSE} />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <p className="note">Green dot: the best b. Rose dot: your guess.</p>
        </section>

        <section className="card" aria-labelledby="next">
          <h2 id="next">
            <BlossomIcon />
            Spring 2027, from the training years only
          </h2>
          <p>
            The straight line puts the center of the 2027 peak bloom at <strong>{dayToDate(pred, 2027)}</strong>. About
            80% of the Normal's chance is between {dayToDate(lo, 2027)} and {dayToDate(hi, 2027)}. This uses only years
            up to 1996. Because {testView.earlier} of the 30 test years bloomed earlier than this center, treat this date
            as too late.
          </p>
        </section>

        <section className="card" aria-labelledby="locked">
          <h2 id="locked">
            <BlossomIcon />
            The locked test set: the last 30 years (1997 to 2026)
          </h2>
          <p>
            The model never saw these years while I built it. I opened them once, at the end, to see how the straight
            line and the reference do on new data.
          </p>
          <div
            className="chart"
            role="img"
            aria-label="Test years 1997 to 2026: the actual bloom day of each year as dots, with the model's predicted center and its 80 percent range as lines"
          >
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={testView.rows} margin={{top: 8, right: 16, bottom: 36, left: 16}}>
                <CartesianGrid stroke={GRID} strokeDasharray="3 3" />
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
                <ZAxis range={[70, 70]} />
                <Tooltip contentStyle={tipStyle} itemStyle={tipStyle} labelStyle={tipStyle} />
                <Scatter dataKey="day" name="actual bloom day" fill={PLUM} isAnimationActive={false} />
                <Line dataKey="mean" name="predicted center" stroke={ROSE} strokeWidth={3} dot={false} isAnimationActive={false} />
                <Line dataKey="lo" name="80% range, low" stroke={ROSE} strokeWidth={2} strokeDasharray="8 6" dot={false} isAnimationActive={false} />
                <Line dataKey="hi" name="80% range, high" stroke={ROSE} strokeWidth={2} strokeDasharray="8 6" dot={false} isAnimationActive={false} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
          <p className="note">Purple dots: what really happened. Rose lines: the model's center and 80% range.</p>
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

          <h3>Where the bloom falls</h3>
          <div
            className="strip"
            role="img"
            aria-label={`Timeline from ${dayToDate(STRIP_FROM, 2027)} to ${dayToDate(STRIP_TO, 2027)}. The model's center is ${dayToDate(pred, 2027)}, its 80 percent range runs from ${dayToDate(lo, 2027)} to ${dayToDate(hi, 2027)}, and the test years averaged ${dayToDate(testView.avgDay, 2027)}.`}
          >
            <div className="label up" style={{left: stripPct(pred)}}>
              <strong>Model center</strong>
              <br />
              {dayToDate(pred, 2027)}
            </div>
            <div className="track">
              <div className="band" style={{left: stripPct(lo), width: `calc(${stripPct(hi)} - ${stripPct(lo)})`}} />
              <div className="dot dot-model" style={{left: stripPct(pred)}} />
              <div className="dot dot-test" style={{left: stripPct(testView.avgDay)}} />
            </div>
            <div className="label down" style={{left: stripPct(testView.avgDay)}}>
              <strong>Test average</strong>
              <br />
              {dayToDate(testView.avgDay, 2027)}
            </div>
            <div className="strip-ends">
              <span>{dayToDate(STRIP_FROM, 2027)}</span>
              <span>{dayToDate(STRIP_TO, 2027)}</span>
            </div>
          </div>
          <p className="note">
            The shaded band is the model's 80% range, {dayToDate(lo, 2027)} to {dayToDate(hi, 2027)}. The test average
            falls outside it, earlier.
          </p>
          <p>
            {testView.earlier} of {testRows.length} test years bloomed earlier than the line's center. The average test
            bloom day was {testView.avgDay.toFixed(1)} ({dayToDate(testView.avgDay, 2027)}).
          </p>
        </section>

        <section className="card" aria-labelledby="mean">
          <h2 id="mean">
            <BlossomIcon />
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

        <section className="card" aria-labelledby="sure">
          <h2 id="sure">
            <BlossomIcon />
            How sure am I?
          </h2>
          <ul>
            <li>
              Quite sure that one straight line over 1,200 years is a poor story. It ties a model with no trend, and
              only {testView.inside} of {testRows.length} test years fell in its 80% range, so it is overconfident.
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
              What would change my mind: a line that starts later, for example in 1900, scoring better than the
              no-trend reference on years it has not seen.
            </li>
          </ul>
          <h3>What didn't work, and what I would do next</h3>
          <p>
            The single straight line from the year 812 did not work. Next I would start the line later, for example in
            1900. I did not try it, because I had already opened the test set, and a fair check needs years the model has
            not seen.
          </p>
        </section>

        <footer className="footer">
          <FooterArt />
          <p className="note">
            Data: Our World in Data, from records by Yasuyuki Aono and colleagues (CC BY). Training years 812 to 1996;
            locked test years 1997 to 2026. The blossom drawings are made in code.
          </p>
        </footer>
      </main>
    </div>
  );
}
