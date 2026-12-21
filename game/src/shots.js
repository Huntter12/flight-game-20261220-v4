// Deterministic screenshot scenes (?shot=cover|chart|victory|defeat&seed=n).
import { freshSortie } from './state.js';

export function applyShot(game, name) {
  if (name === 'chart') {
    game.screen = 'chart';
    game.selectedMission = 3;
    game.progress.coins = 740;
    game.progress.upgrades = { engine: 2, wing: 1, tank: 2, hull: 1, kit: 2, brakes: 1 };
    game.progress.bestGrades = { 1: 'A', 2: 'B', 3: 'S' };
    game.progress.logbook = [
      'M. Alvarez — kit in the ring, hiker walking out at dawn.',
      'Spire Slalom flown clean; new best grade B on the board.',
      'Crosswind drop: aim upwind, the flare smoke tells the truth.',
    ];
    return;
  }
  const sortie = freshSortie(3, game.progress, game.seed);
  game.sortie = sortie;
  if (name === 'cover') {
    // Cockpit-first hero moment: gates done, flare and ring dead ahead,
    // dirt strip converging beyond, town and train in frame.
    sortie.course.gates.forEach((g) => { g.state = 'hit'; });
    sortie.gatesHit = sortie.course.gates.length;
    sortie.dist = sortie.course.drop.dist - 820;
    sortie.x = sortie.course.drop.x - 4;
    sortie.alt = 1040; sortie.speed = 118; sortie.throttle = 0.72;
    sortie.heading = 352; sortie.vspeed = 240; sortie.roll = 0.06; sortie.pitch = 0.08;
    sortie.fuel = 76; sortie.hull = 92; sortie.gear = false; sortie.flaps = false;
    sortie.score = 2840; sortie.time = 96; sortie.trainT = 0.5;
    sortie.message = ''; sortie.messageT = 0;
    game.screen = 'flight';
    game.cover = true;
    return;
  }
  if (name === 'victory') {
    sortie.course.gates.forEach((g) => { g.state = 'hit'; });
    sortie.gatesHit = sortie.course.gates.length;
    sortie.dropScore = 940; sortie.dropDistErr = 39; sortie.kitAboard = false;
    sortie.landed = { score: 905, centre: 6, speed: 71, sink: -310 };
    sortie.hull = 88; sortie.time = 138; sortie.score = 4210;
    sortie.dist = sortie.course.strip.dist + 420;
    sortie.alt = 0; sortie.speed = 0; sortie.gear = true; sortie.flaps = true;
    game.result = { coins: 320 };
    game.screen = 'victory';
    return;
  }
  if (name === 'defeat') {
    sortie.course.gates[0].state = 'hit';
    sortie.course.gates[1].state = 'hit';
    sortie.course.gates[2].state = 'missed';
    sortie.gatesHit = 2; sortie.gatesMissed = 1;
    sortie.dropScore = 410; sortie.dropDistErr = 381; sortie.kitAboard = false;
    sortie.hull = 0; sortie.time = 164; sortie.score = 1690;
    sortie.cause = 'Hull broken up against the canyon rock';
    sortie.dist = sortie.course.drop.dist + 500;
    sortie.alt = 420; sortie.speed = 64; sortie.roll = 0.5; sortie.pitch = -0.3;
    sortie.gear = true; sortie.fuel = 21;
    game.screen = 'defeat';
  }
}
