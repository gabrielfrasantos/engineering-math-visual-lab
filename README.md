# Engineering Math Visual Lab

Interactive 3D lessons that rebuild an engineer's mathematics, from logic and proofs to matrices, control and signals:
predict, test, break, prove.

![The Determinant lesson: with "linear" off, two equal cubes get different volume factors](doc/images/determinant-break.png)

You read one claim and commit to a prediction. The controls stay locked until you do. Then you test the claim in 3D,
break its hypothesis, read the proof and answer one new question.

## Status

| Part | State |
|---|---|
| Lessons *If … then*, *Every and some*, *Axioms and definitions*, *Theorem to corollary*, *Three ways to prove* (Foundations 1 to 5), *A matrix moves space*, *Order matters*, *Determinant*, *Rank and null space*, *Solving equations*, *Projection*, *Eigenvectors*, *Turn, stretch, turn* and *Conditioning* (Matrices 1 to 9), lesson list | Work |
| Saved progress in the browser, with export, import and erase | Works |
| Reviews: each claim comes back with new numbers, after 7 and 21 days, or from 1 day on after a wrong answer | Work |
| Final problem of Foundations: *Repair a false claim* | Works |
| Final problem of Matrices: *Recover the true arrow* | Works |
| Public address | [math.gfdossantos.com](https://math.gfdossantos.com) |

The [design document](doc/design/visual-lab.md) describes the complete app.
The [architecture document](doc/architecture/web-app.md) names the parts and the technology.

## Run

You need Node.js 22 or later.

```bash
npm ci
```

```bash
npm run dev
```

## Test

```bash
npm run check && npm test
```

```bash
npm run build && npm run browser
```

The last command needs a browser once: `npx playwright install chromium`.
