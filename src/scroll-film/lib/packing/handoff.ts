// The 3D pallet dissolves into the truck film during its opening pullback.
// Frame bounds are measured in the video's native 1920 × 1076 coordinates.
export const PALLET_HANDOFF = {
  packingLength: 9.5,
  approachStart: 6.7,
  start: 7.8,
  duration: 0.28,
  from: { time: 1, left: 456, top: 198, width: 1100, height: 300 },
  to: { time: 1.25, left: 516, top: 212, width: 994, height: 246 },
} as const;
