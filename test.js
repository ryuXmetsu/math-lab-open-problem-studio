'use strict';
const assert = require('node:assert/strict');
const M = require('./math.js');
assert.deepEqual(M.collatz(6).values, ['6','3','10','5','16','8','4','2','1']);
assert.equal(M.collatz(27).steps, 111);
assert.equal(M.collatz(27).peak, '9232');
assert.equal(M.collatz(27, 2).reachedOne, false);
assert.throws(() => M.collatz(0));
const sieve = M.primeSieve(100);
assert.equal(sieve[1], 0);
assert.equal(sieve[97], 1);
assert.deepEqual(M.goldbach(10, sieve), [[3,7],[5,5]]);
assert.throws(() => M.goldbach(9, sieve));
assert.equal(M.square(169), true);
assert.equal(M.square(170), false);
const chunks = [...M.cuboidSearch(250)];
assert.ok(chunks.some(c => c.faceMatches > 0)); // Euler brick 44, 117, 240
assert.equal(chunks.flatMap(c => c.matches).length, 0);
const points = [[0,0],[3,4],[0,5]];
assert.equal(M.geometry(points).unitEdges.length, 2);
assert.equal(M.geometry(points).distinct, 2);
const optimized = M.optimize(points, 'unit', 500, 42);
assert.deepEqual(optimized, M.optimize(points, 'unit', 500, 42));
assert.ok(M.geometry(optimized).unitEdges.length >= M.geometry(points).unitEdges.length);
assert.deepEqual(M.twinPrimes(20), [[3,5],[5,7],[11,13],[17,19]]);
assert.deepEqual(M.twinPrimes(4), []);
assert.equal(M.oddPerfectSearch(1000).checked, 499);
assert.deepEqual(M.oddPerfectSearch(1000).matches, []);
assert.equal(M.oddPerfectSearch(9).closest.find(v=>v.n===9).properDivisorSum, 4);
for (let n=2;n<=5000;n++) {
  const t=M.erdosStraus(n);
  assert.ok(t, 'No decomposition for '+n);
  const [a,b,c]=t;
  assert.ok(a<=b && b<=c);
  const [x,y,z]=[a,b,c].map(BigInt);
  assert.equal(4n*x*y*z, BigInt(n)*(x*y+x*z+y*z));
}
assert.throws(()=>M.erdosStraus(1));
function trialPrime(n) {
  if (n < 2) return false;
  for (let d=2;d*d<=n;d++) if(n%d===0) return false;
  return true;
}
const smallSieve=M.primeSieve(10000);
for(let n=0;n<=10000;n++) assert.equal(Boolean(smallSieve[n]),trialPrime(n),'prime '+n);
for(let n=4;n<=500;n+=2) {
  const expected=[];
  for(let p=2;p<=n/2;p++) if(trialPrime(p)&&trialPrime(n-p)) expected.push([p,n-p]);
  assert.deepEqual(M.goldbach(n,smallSieve),expected);
}
const odd=M.oddPerfectSearch(1000);
const expectedClosest=[];
for(let n=3;n<=1000;n+=2) {
  let sum=0;
  for(let d=1;d<n;d++) if(n%d===0) sum+=d;
  expectedClosest.push({n,properDivisorSum:sum,gap:Math.abs(sum-n)});
}
expectedClosest.sort((a,b)=>a.gap-b.gap||a.n-b.n);
assert.deepEqual(odd.closest,expectedClosest.slice(0,20));
assert.equal(M.oddPerfectSearch(2).checked,0);
assert.deepEqual(M.collatz(1).values,['1']);
for(const mode of ['unit','distinct']) {
  const start=[[0,0],[3,4],[0,5],[5,0]], best=M.optimize(start,mode,1000,99);
  const score=p=>mode==='unit'?M.geometry(p).unitEdges.length:-M.geometry(p).distinct;
  assert.ok(score(best)>=score(start));
  assert.deepEqual(best,M.optimize(start,mode,1000,99));
}
console.log('All Math Lab tests passed.');
