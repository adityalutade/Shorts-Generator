import bibleRaw from './bible.json';

export type CharacterBible = typeof bibleRaw;
export const CHARACTER_BIBLE = bibleRaw;

export const NIMBU_SPEC = bibleRaw.characters.nimbu;
export const IRON_SPEC = bibleRaw.characters.iron;
export const RBC_SPEC = bibleRaw.characters.rbc;
export const CHAI_SPEC = bibleRaw.characters.chai;

/**
 * Clamps any 3D limb point (elbow/wrist) outside the character's cylindrical body/face
 * safe-clearance radius so arms and props (e.g. Chai's wristwatch) never clip into the face.
 */
export function clampToSafeClearance(
  pt: [number, number, number],
  clearanceRadius: number,
  minFrontZ = 0.72,
): [number, number, number] {
  const [x, y, z] = pt;
  const r = Math.hypot(x, z);
  if (r >= clearanceRadius) {
    return [x, y, z];
  }
  const scale = clearanceRadius / Math.max(0.001, r);
  return [x * scale, y, Math.max(minFrontZ, z * scale)];
}
