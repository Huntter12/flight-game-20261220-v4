// Central game state: pilot progress, the live sortie and its scoring ledger.
import { MISSIONS, missionById } from './missions.js';
import { freshUpgrades, derivedStats } from './upgrades.js';
import { makeRng, rngRange } from './rng.js';

export function freshProgress() {
  return {
    coins: 260, upgrades: freshUpgrades(), unlocked: 8, bestGrades: {},
    logbook: [
      'M. Alvarez — flare sighted on Coyote Ledge, kit requested.',
      'Town strip: graded dirt, windsock at the north end.',
      'Freight crosses the trestle every few minutes.',
    ],
  };
}

export function buildCourse(mission, seed) {
  const rng = makeRng(seed * 7919 + mission.id * 104729);
  const gates = [];
  let dist = 900;
  for (let i = 0; i < mission.gates; i++) {
    gates.push({
      dist, x: Math.round(rngRange(rng, -46, 46)),
      alt: Math.round(rngRange(rng, 800, 1500)),
      radius: mission.id === 2 ? 30 : 38, state: 'open',
    });
    dist += Math.round(rngRange(rng, 980, 1250));
  }
  const dropDist = dist + 700;
  const stripDist = dropDist + 1600;
  return {
    gates,
    drop: { dist: dropDist, x: Math.round(rngRange(rng, -18, 18)) },
    strip: { dist: stripDist, length: 900, x: 0 },
    endDist: stripDist + 1100,
    bridgeDist: gates[Math.min(2, gates.length - 1)].dist + 380,
  };
}

export function freshSortie(missionId, progress, seed = 7) {
  const mission = missionById(missionId);
  const stats = derivedStats(progress.upgrades);
  const fuelStart = Math.min(stats.fuelCapacity, mission.fuel + (stats.fuelCapacity - 100));
  return {
    mission, stats, course: buildCourse(mission, seed), seed,
    dist: 0, x: 0, alt: 1150, speed: 102, throttle: 0.62,
    pitch: 0, roll: 0, heading: 352, vspeed: 0,
    fuel: fuelStart, hull: stats.maxHull,
    gear: false, flaps: false, kitAboard: true, kit: null, dropScore: null, dropDistErr: null,
    gatesHit: 0, gatesMissed: 0, score: 0, time: 0, phase: 'gates',
    windNow: mission.wind, gustNow: 0, stalled: false, engineOut: false,
    message: 'Thread the glowing gates between the spires', messageT: 6,
    landed: null, cause: null, assist: true, camera: 'cockpit',
    trainT: 0, scrapeT: 0, shake: 0,
  };
}

export function gradeFor(sortie) {
  const gateFrac = sortie.course.gates.length ? sortie.gatesHit / sortie.course.gates.length : 1;
  const dropFrac = sortie.dropScore == null ? 0 : sortie.dropScore / 1000;
  const landFrac = sortie.landed ? sortie.landed.score / 1000 : 0;
  const hullFrac = Math.max(0, sortie.hull / sortie.stats.maxHull);
  const timeFrac = Math.max(0, Math.min(1, sortie.mission.par / Math.max(1, sortie.time)));
  const total = Math.round(1000 * (0.34 * gateFrac + 0.26 * dropFrac + 0.24 * landFrac + 0.08 * hullFrac + 0.08 * timeFrac));
  const letter = total >= 880 ? 'S' : total >= 760 ? 'A' : total >= 620 ? 'B' : total >= 470 ? 'C' : 'D';
  return { total, letter, gateFrac, dropFrac, landFrac, hullFrac, timeFrac };
}

export function createGame(seed = 7) {
  return {
    screen: 'chart', seed, progress: freshProgress(),
    selectedMission: 3, sortie: null, result: null,
    paused: false, help: false, muted: false, time: 0,
    buttons: [], hover: null, notice: '',
  };
}
export { MISSIONS };
