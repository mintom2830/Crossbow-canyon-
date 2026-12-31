// Numbers only, so the simulation can run without any graphics.
export const GUNS = {
  pistol:   { id: 'pistol', name: 'Pistol', note: 'Twelve rounds. Light and quick to aim.', dmg: 21, rate: .20, mag: 12, reload: 1.45, spread: .010, kick: .020, auto: false, price: 0 },
  revolver: { id: 'revolver', name: 'Revolver', note: 'Six heavy rounds. Each hits nearly twice as hard.', dmg: 40, rate: .44, mag: 6, reload: 2.2, spread: .006, kick: .050, auto: false, price: 500000 },
  carbine:  { id: 'carbine', name: 'Carbine', note: 'Thirty rounds. Hold the trigger to keep firing.', dmg: 13, rate: .105, mag: 30, reload: 2.0, spread: .013, kick: .013, auto: true, price: 2000000, two: true },
};
