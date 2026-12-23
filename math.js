/* Pure, reproducible calculations shared by the UI and Node tests. */
(function (root) {
  'use strict';
  function collatz(value, limit = 10000) {
    let n = BigInt(value);
    if (n < 1n) throw new RangeError('Enter a positive integer.');
    const values = [n.toString()];
    let peak = n;
    for (let i = 0; n !== 1n && i < limit; i++) {
      n = n % 2n === 0n ? n / 2n : 3n * n + 1n;
      if (n > peak) peak = n;
      values.push(n.toString());
    }
    return { values, steps: values.length - 1, peak: peak.toString(), reachedOne: n === 1n };
  }
  function primeSieve(limit) {
    const prime = new Uint8Array(limit + 1);
    prime.fill(1, 2);
    for (let p = 2; p * p <= limit; p++) if (prime[p])
      for (let k = p * p; k <= limit; k += p) prime[k] = 0;
    return prime;
  }
  function goldbach(n, prime) {
    if (n < 4 || n % 2) throw new RangeError('Enter an even integer of at least 4.');
    const pairs = [];
    for (let p = 2; p <= n / 2; p++) if (prime[p] && prime[n - p]) pairs.push([p, n - p]);
    return pairs;
  }
  function square(n) { const r = Math.round(Math.sqrt(n)); return r * r === n; }
  function* cuboidSearch(max) {
    let checked = 0, faceMatches = 0;
    for (let a = 1; a < max - 1; a++) {
      const matches = [];
      for (let b = a + 1; b < max; b++) {
        if (!square(a * a + b * b)) continue;
        for (let c = b + 1; c <= max; c++) {
          checked++;
          if (square(a * a + c * c) && square(b * b + c * c)) {
            faceMatches++;
            if (square(a * a + b * b + c * c)) matches.push([a, b, c]);
          }
        }
      }
      yield { a, checkedAfterFaceFilter: checked, faceMatches, matches };
    }
  }
  function geometry(points) {
    const distances = new Set();
    const unitEdges = [];
    for (let i = 0; i < points.length; i++) for (let j = i + 1; j < points.length; j++) {
      const d = (points[i][0] - points[j][0]) ** 2 + (points[i][1] - points[j][1]) ** 2;
      distances.add(d);
      if (d === 25) unitEdges.push([i, j]);
    }
    return { distinct: distances.size, unitEdges };
  }
  function random(seed) {
    let state = seed >>> 0;
    return () => { state = (Math.imul(1664525, state) + 1013904223) >>> 0; return state / 4294967296; };
  }
  function optimize(points, mode, iterations, seed) {
    const rand = random(seed);
    let best = points.map(p => [...p]);
    const score = p => { const g = geometry(p); return mode === 'unit' ? g.unitEdges.length : -g.distinct; };
    let bestScore = score(best);
    for (let t = 0; t < iterations; t++) {
      const candidate = best.map(p => [...p]);
      const i = Math.floor(rand() * candidate.length);
      const x = Math.floor(rand() * 21), y = Math.floor(rand() * 21);
      if (candidate.some((p, j) => j !== i && p[0] === x && p[1] === y)) continue;
      candidate[i] = [x, y];
      const s = score(candidate);
      if (s >= bestScore) { best = candidate; bestScore = s; }
    }
    return best;
  }
  const api = { collatz, primeSieve, goldbach, square, cuboidSearch, geometry, random, optimize };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.MathLab = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
