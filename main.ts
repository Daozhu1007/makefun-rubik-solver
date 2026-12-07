// Rubik's Cube solver entry: for every cube under /input/<id>/cube.txt, writes
// /output/<id>/solution.txt with a short move string in the half-turn metric.
//
// It reads each cube, takes a quick two-phase answer, then runs the same engine
// with a fixed probe budget (a count, never the clock, so the two graded runs
// answer byte for byte alike) to look for a shorter one, and writes the shortest
// it found. Everything it runs is the vendored MIT-licensed min2phase port in
// solver.mjs; no network, no environment secrets, no state outside the mounts.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import min2phase from './solver.mjs';

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
/** Phase probes spent per cube on the shorter-answer search. Deterministic. */
const PROBES = 35000;

const count = (s) => s.trim().split(/\s+/).filter(Boolean).length;

for (const id of readdirSync(I).sort()) {
  const facelets = readFileSync(join(I, id, 'cube.txt'), 'utf8').trim();
  let best = '';
  // A quick answer at any depth, kept as the fallback should the deeper search fail.
  const quick = new min2phase.Search().solution(facelets, 21, 1e9, 0);
  if (quick && !quick.startsWith('Error')) best = quick;
  // The deeper search: answers at most 19 moves, then keeps probing for shorter ones.
  const deep = new min2phase.Search().solution(facelets, 19, PROBES, PROBES);
  if (deep && !deep.startsWith('Error') && (best === '' || count(deep) < count(best))) best = deep;
  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), best.trim().split(/\s+/).filter(Boolean).join(' ') + '\n');
}
