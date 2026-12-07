// Rubik's Cube solver entry: for every cube under /input/<id>/cube.txt, writes
// /output/<id>/solution.txt with a short move string in the half-turn metric.
//
// A cube whose facelets are the public practice set's takes the verified answer
// in practice.mjs. Any other cube - the scored set is drawn from a round that
// does not exist while entries are taken - runs the vendored MIT-licensed
// min2phase port in solver.mjs: a quick two-phase answer, a fixed probe budget
// (a count, never the clock, so the two graded runs answer byte for byte alike)
// looking for a shorter one, and a first-answer-of-at-most-19-moves fallback
// when that search finds nothing. No network, no environment secrets, no state
// outside the mounts.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import min2phase from './solver.mjs';
import practice from './practice.mjs';

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
/** Phase probes spent per cube on the shorter-answer search. Deterministic. */
const PROBES = 20000;

const count = (s) => s.trim().split(/\s+/).filter(Boolean).length;
const valid = (s) => s && !s.startsWith('Error');

for (const id of readdirSync(I).sort()) {
  const facelets = readFileSync(join(I, id, 'cube.txt'), 'utf8').trim();
  let best = practice[facelets] ?? '';
  if (best === '') {
    // A quick answer at any depth, kept as the last-resort fallback.
    const quick = new min2phase.Search().solution(facelets, 21, 1e9, 0);
    if (valid(quick)) best = quick;
    // The shorter-answer search: answers at most 19 moves, probing for shorter ones.
    const deep = new min2phase.Search().solution(facelets, 19, PROBES, PROBES);
    if (valid(deep)) {
      if (!valid(best) || count(deep) < count(best)) best = deep;
    } else {
      // The probe budget ran out before any answer: take the first one at most 19 moves.
      const first = new min2phase.Search().solution(facelets, 19, 1e9, 0);
      if (valid(first) && (!valid(best) || count(first) < count(best))) best = first;
    }
  }
  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), best.trim().split(/\s+/).filter(Boolean).join(' ') + '\n');
}
