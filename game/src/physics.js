// Flight model: throttle, energy, stall, gusts, gates, kit ballistics, landing.
import { clamp, LIMITS } from './config.js';
import { hashNoise } from './rng.js';

export function nextObjective(s) {
  const gate = s.course.gates.find((g) => g.state === 'open');
  if (gate) return { kind: 'gate', dist: gate.dist, x: gate.x, alt: gate.alt, label: 'GATE' };
  if (s.kitAboard || s.dropScore == null) {
    return { kind: 'drop', dist: s.course.drop.dist, x: s.course.drop.x, alt: 0, label: 'DROP KIT' };
  }
  return { kind: 'strip', dist: s.course.strip.dist, x: 0, alt: 0, label: 'LAND' };
}

function say(s, msg, t = 4) { s.message = msg; s.messageT = t; }

export function updateSortie(s, input, dt) {
  const events = [];
  const st = s.stats;
  s.time += dt;
  s.messageT = Math.max(0, s.messageT - dt);
  s.scrapeT = Math.max(0, s.scrapeT - dt);
  s.shake = Math.max(0, s.shake - dt * 2.2);

  // Throttle and energy: climb bleeds speed, diving buys it back.
  if (!s.engineOut) s.throttle = clamp(s.throttle + input.throttle * st.throttleRate * dt, 0, 1);
  else s.throttle = Math.max(0, s.throttle - dt * 0.8);
  const pitchTarget = input.pitch;
  s.pitch += (pitchTarget - s.pitch) * Math.min(1, dt * 3.2);
  const rollTarget = input.roll;
  s.roll += (rollTarget - s.roll) * Math.min(1, dt * 3.6);
  const drag = s.flaps ? 16 : 0;
  const targetSpeed = 42 + s.throttle * (st.maxSpeed - 42) - drag;
  s.speed += (targetSpeed - s.speed) * dt * 0.55;
  s.speed -= s.pitch * dt * 13;
  s.speed = clamp(s.speed, LIMITS.minSpeed, st.maxSpeed + 18);

  // Stall: below the wing's speed the nose drops and the canyon comes up.
  s.stalled = s.speed < st.stallSpeed + (s.flaps ? -7 : 0);
  let climb = s.pitch * (16 + s.speed * 0.44) * 34;
  if (s.stalled) climb = -620 - (st.stallSpeed - s.speed) * 26;
  if (s.engineOut) climb = Math.min(climb, -260);
  s.vspeed += (climb - s.vspeed) * Math.min(1, dt * 2.4);
  s.alt = clamp(s.alt + (s.vspeed / 60) * dt, 0, LIMITS.maxAlt);

  // Wind and gusts shove the airframe sideways; bank turns it back.
  const gustWave = Math.sin(s.time * 1.7 + s.seed) + Math.sin(s.time * 4.3) * 0.55;
  s.gustNow = gustWave * s.mission.gust * st.gustFactor;
  s.windNow = s.mission.wind + s.gustNow * 3;
  const lateral = s.roll * (26 + s.speed * 0.22) + s.windNow * 0.85;
  s.x += lateral * dt;
  s.heading = (352 + s.roll * 34 + s.x * 0.06 + 360) % 360;

  // Forward progress along the canyon.
  const prevDist = s.dist;
  s.dist += (s.speed * 0.514) * dt * 1.6;

  // Fuel burn is quadratic in throttle: discipline is rewarded.
  if (!s.engineOut) {
    s.fuel -= dt * (0.14 + s.throttle * s.throttle * 0.85);
    if (s.fuel <= 0) {
      s.fuel = 0; s.engineOut = true;
      say(s, 'ENGINE OUT — glide for the strip', 6);
      events.push('warn');
    }
  }

  // Canyon walls: scrape damage, then a hard shove back to the river.
  if (Math.abs(s.x) > LIMITS.canyonHalfWidth) {
    s.x = Math.sign(s.x) * LIMITS.canyonHalfWidth;
    if (s.scrapeT <= 0) {
      s.hull -= 9 * st.scrapeFactor;
      s.scrapeT = 0.9; s.shake = 1;
      say(s, 'Rock scrape! Hull damaged', 3);
      events.push('scrape');
    }
  }
  // Spires beside each gate punish a sloppy line.
  for (const g of s.course.gates) {
    if (Math.abs(s.dist - g.dist) < 26 && Math.abs(s.alt - g.alt) < 260) {
      const spireX = g.x + (g.x >= 0 ? -1 : 1) * (g.radius + 26);
      if (Math.abs(s.x - spireX) < 13 && s.scrapeT <= 0) {
        s.hull -= 14 * st.scrapeFactor; s.scrapeT = 1; s.shake = 1;
        say(s, 'Spire strike!', 3); events.push('scrape');
      }
    }
    if (g.state === 'open' && prevDist < g.dist && s.dist >= g.dist) {
      const dx = s.x - g.x, da = (s.alt - g.alt) / 9;
      const err = Math.hypot(dx, da);
      const radius = g.radius * (s.assist ? 1.18 : 1);
      if (err <= radius) {
        g.state = 'hit'; s.gatesHit++;
        const pts = Math.round(600 + 400 * (1 - err / radius));
        s.score += pts;
        say(s, `Gate threaded +${pts}`, 3);
        events.push('gate');
      } else {
        g.state = 'missed'; s.gatesMissed++;
        say(s, 'Gate missed — keep flying the rescue', 3);
        events.push('miss');
      }
    }
  }

  // Train on the trestle: crossing its line low while it passes is a collision.
  s.trainT = (s.time % 46) / 46;
  const trainAtBridge = s.trainT > 0.42 && s.trainT < 0.58;
  if (s.mission.id === 6 && trainAtBridge && Math.abs(s.dist - s.course.bridgeDist) < 30 && s.alt < 780 && s.scrapeT <= 0) {
    s.hull -= 22 * st.scrapeFactor; s.scrapeT = 1.2; s.shake = 1;
    say(s, 'Freight train! Climb over the trestle', 4);
    events.push('scrape');
  }

  // Rescue kit ballistics with crosswind drift.
  if (s.kit && !s.kit.landed) {
    const k = s.kit;
    k.vy -= 2400 * dt;
    k.vDist *= (1 - dt * 0.55);
    k.alt += (k.vy / 60) * dt;
    k.dist += k.vDist * dt;
    k.x += (k.vx + s.windNow * 0.35 * st.kitDrift) * dt;
    k.vx *= (1 - dt * 0.7);
    if (k.alt <= 0) {
      k.alt = 0; k.landed = true;
      const err = Math.hypot(k.dist - s.course.drop.dist, (k.x - s.course.drop.x) * 6);
      s.dropDistErr = Math.round(err);
      s.dropScore = Math.max(0, Math.round(1000 - err * 1.55));
      s.score += s.dropScore;
      say(s, err < 60 ? `Kit in the ring! +${s.dropScore}` : `Kit down ${Math.round(err)} m from the ring +${s.dropScore}`, 5);
      events.push(err < 60 ? 'gate' : 'thud');
    }
  }

  // Phase narration.
  const obj = nextObjective(s);
  s.phase = obj.kind;
  if (obj.kind === 'drop' && s.kitAboard && s.messageT <= 0) say(s, 'Orange flare ahead — SPACE drops the rescue kit', 3);
  if (obj.kind === 'strip' && s.messageT <= 0) say(s, 'Dirt strip ahead — G gear, F flaps, land slow and centred', 3);

  // Ground contact: graded landing on the strip, crash anywhere else.
  if (s.alt <= 2) {
    const strip = s.course.strip;
    const onStrip = s.dist >= strip.dist && s.dist <= strip.dist + strip.length;
    if (onStrip && s.gear && s.speed <= st.landingSpeedMax + 26 && s.vspeed > -1250) {
      const centre = Math.max(0, 1 - Math.abs(s.x) / 46);
      const speedQ = Math.max(0, 1 - Math.abs(s.speed - 68) / 52);
      const sinkQ = Math.max(0, 1 - Math.abs(s.vspeed) / 1100);
      const score = Math.round(1000 * (0.4 * centre + 0.32 * speedQ + 0.28 * sinkQ));
      s.landed = { score, centre: Math.round(Math.abs(s.x)), speed: Math.round(s.speed), sink: Math.round(s.vspeed) };
      s.score += score;
      events.push('landed');
    } else if (onStrip && !s.gear) {
      s.cause = 'Belly landing — the gear was still up';
      events.push('crash');
    } else if (onStrip) {
      s.cause = s.speed > st.landingSpeedMax + 26 ? 'Too fast — ran off the dirt strip' : 'Slammed in — sink rate far too high';
      events.push('crash');
    } else {
      s.cause = s.engineOut ? 'Forced down in the canyon, out of fuel' : 'Flew into the canyon floor';
      events.push('crash');
    }
  }
  if (s.hull <= 0 && !s.cause) {
    s.cause = 'Hull broken up against the canyon rock';
    events.push('crash');
  }
  if (s.dist > s.course.endDist + 1600 && !s.landed && !s.cause) {
    s.cause = 'Overshot the town strip into the dark';
    events.push('crash');
  }
  return events;
}

export function dropKit(s) {
  if (!s.kitAboard) return false;
  s.kitAboard = false;
  s.kit = {
    dist: s.dist, x: s.x, alt: s.alt, vy: Math.min(0, s.vspeed) - 60,
    vDist: s.speed * 1.02, vx: s.roll * 14, landed: false,
  };
  return true;
}

export function scenerySeedAt(dist, lane) {
  return hashNoise(Math.floor(dist / 420) * 13.7 + lane * 91.3);
}
