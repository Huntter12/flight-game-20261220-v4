// The eight DUSTLINE sorties: each changes the goal, weather and failure pressure.
export const MISSIONS = [
  { id: 1, name: 'Calm Canyon Circuit', goal: 'Thread 5 gates, drop the kit, land by the town',
    gates: 5, wind: 2, gust: 0.2, fuel: 100, dust: 0, par: 150, reward: 120, twist: 'Gentle evening air. Learn the canyon.' },
  { id: 2, name: 'Spire Slalom', goal: 'Weave 8 tight spire gates without scraping rock',
    gates: 8, wind: 4, gust: 0.35, fuel: 95, dust: 0, par: 175, reward: 170, twist: 'Gates hug the spires. Bank early, bank smooth.' },
  { id: 3, name: 'Crosswind Kit Drop', goal: 'Beat a hard crosswind and put the kit in the ring',
    gates: 4, wind: 14, gust: 0.7, fuel: 100, dust: 0.1, par: 150, reward: 190, twist: 'The kit drifts downwind. Aim upwind of the flare.' },
  { id: 4, name: 'Low-Fuel Return', goal: 'Nurse a quarter tank home through 6 gates',
    gates: 6, wind: 5, gust: 0.3, fuel: 34, dust: 0, par: 140, reward: 210, twist: 'Full throttle drinks the tank. Glide the descents.' },
  { id: 5, name: 'Dust Storm Run', goal: 'Fly the gates half-blind in blowing dust',
    gates: 6, wind: 11, gust: 1.0, fuel: 100, dust: 0.85, par: 185, reward: 240, twist: 'Dust devils shove the wings. Trust the panel.' },
  { id: 6, name: 'Train-Timing Crossing', goal: 'Cross the trestle between freight trains',
    gates: 6, wind: 6, gust: 0.45, fuel: 100, dust: 0.15, par: 160, reward: 260, twist: 'The bridge gate is only safe between trains.' },
  { id: 7, name: 'Gusty Strip Landing', goal: 'Short gates, then a gusty dirt-strip arrival',
    gates: 3, wind: 12, gust: 1.1, fuel: 100, dust: 0.25, par: 130, reward: 280, twist: 'Gear down, flaps out, crab into the gusts.' },
  { id: 8, name: 'Sunset Time Trial', goal: 'Nine gates against the dying light',
    gates: 9, wind: 7, gust: 0.55, fuel: 88, dust: 0.1, par: 150, reward: 340, twist: 'Beat par for the gold grade. The sun will not wait.' },
];
export function missionById(id) { return MISSIONS.find((m) => m.id === id) || MISSIONS[0]; }
