// Hangar upgrades: six lines of three tiers, bought with rescue coins.
export const UPGRADES = [
  { key: 'engine', name: 'Engine', icon: 'ENG', desc: '+top speed, faster throttle', costs: [80, 160, 300] },
  { key: 'wing', name: 'Wing Kit', icon: 'WNG', desc: 'lower stall, gentler gusts', costs: [70, 150, 280] },
  { key: 'tank', name: 'Long Tank', icon: 'TNK', desc: '+fuel capacity', costs: [60, 130, 240] },
  { key: 'hull', name: 'Hull Plating', icon: 'HUL', desc: '+hull, softer scrapes', costs: [70, 150, 270] },
  { key: 'kit', name: 'Guided Kit', icon: 'KIT', desc: 'kit drifts less in wind', costs: [90, 180, 320] },
  { key: 'brakes', name: 'Bush Brakes', icon: 'BRK', desc: 'wider safe landing speed', costs: [60, 140, 260] },
];
export function freshUpgrades() {
  const u = {};
  for (const line of UPGRADES) u[line.key] = 0;
  return u;
}
export function derivedStats(up) {
  return {
    maxSpeed: 168 + up.engine * 9,
    throttleRate: 0.55 + up.engine * 0.12,
    stallSpeed: 56 - up.wing * 4,
    gustFactor: 1 - up.wing * 0.16,
    fuelCapacity: 100 + up.tank * 22,
    maxHull: 100 + up.hull * 25,
    scrapeFactor: 1 - up.hull * 0.18,
    kitDrift: 1 - up.kit * 0.26,
    landingSpeedMax: 88 + up.brakes * 9,
  };
}
