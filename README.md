# Math Lab

**[Launch Math Lab on Vercel](https://math-lab-six.vercel.app)**

A dependency-free browser workspace for exploring eight open mathematics problems. All calculations run locally. No account, API key, server, or build step is required.

## Run

Open `index.html` in a modern browser. Alternatively, serve this directory with any static file server. For example, with Python installed, run `python -m http.server 8000` here and visit `http://localhost:8000`.

## Explorers

- **Collatz Lab** includes play, pause, step, reset, speed and timeline controls. It uses arbitrary-precision integers and plots a trajectory on a logarithmic scale. Each run stops at 1 or after 10,000 steps.
- **Perfect Cuboid Finder** checks distinct positive edges up to a chosen bound of 500. It filters by the first face diagonal before checking the others and the space diagonal. Face matches include Euler bricks without an integer space diagonal.
- **Goldbach Explorer** includes animated pair playback. It uses a prime sieve to enumerate unordered prime pairs for an even integer up to 1,000,000.
- **Twin Prime Explorer** includes animated pair playback and enumerates prime pairs two apart up to 1,000,000.
- **Odd Perfect Number Search** compares odd integers with their proper divisor sums up to 1,000,000.
- **Erdős–Straus Explorer** finds a unit fraction decomposition for 4/n with 2 ≤ n ≤ 5000.
- **Unit Distance Lab** lets you edit points on a grid and maximize pairs at distance one.
- **Distinct Distance Lab** minimizes the number of distinct distances on the same grid.

For geometry, one unit equals five grid steps. Squared integer distances avoid floating-point equality tests. Optimization uses seeded, greedy random mutations and is restricted to the grid. The same seed reproduces a run given the same starting points. Click a grid position to add or remove a point, with a range of 2–40 points. The two geometry explorers share the current arrangement.

Use **Export JSON** to save the current experiment. Cuboid exports record whether the search completed and the last processed smallest edge. Calculations are bounded experiments and do not establish a general conjecture or global optimum.

## Tests

With Node.js installed, run `node test.js` from this directory. Tests cover sequence values, primality, cuboid filtering, geometry and deterministic optimization.

For browser smoke tests, run `npm run test:browser` with Node.js 22 or newer and Edge or Chrome installed. Set `CHROME_PATH` to override the browser executable. The test builds the site, opens it in a temporary headless browser profile, and checks navigation, inputs, exports, search controls and grid editing. Localhost access is required.

## Deploy to Vercel

Import the repository into Vercel as a new project. The included `vercel.json` builds the static site with Node.js and serves `dist/`. No environment variables are needed. Connect the GitHub repository for automatic deployments on pushes. To build locally, run `node build.js`.

## Files

`index.html`, `styles.css`, and `app.js` provide the interface. `math.js` contains the calculation functions, and `test.js` exercises them with Node's built-in assertions.

## References

- [Collatz conjecture](https://mathworld.wolfram.com/CollatzConjecture.html)
- [Perfect cuboid](https://mathworld.wolfram.com/PerfectCuboid.html)
- [Goldbach conjecture](https://mathworld.wolfram.com/GoldbachConjecture.html)
- [Unit distance problem](https://oeis.org/A186705)
- [Erdős distinct distances](https://mathworld.wolfram.com/ErdosDistinctDistancesProblem.html)
