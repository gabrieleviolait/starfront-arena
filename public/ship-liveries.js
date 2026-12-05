export const CAMOUFLAGE_PALETTES = new Map([
  ['woodland', [
    [.261, .315, .153], // Olive
    [.117, .212, .095], // Forest green
    [.329, .243, .135], // Earth
    [.066, .096, .041] // Dark olive
  ]],
  ['urban', [
    [.351, .351, .351], // Concrete gray
    [.171, .171, .171], // Charcoal
    [.468, .468, .468], // Light gray
    [.059, .059, .059] // Black
  ]],
  ['naval', [
    [.19, .30, .40], // Slate blue
    [.09, .18, .29], // Navy blue
    [.43, .52, .59], // Sea gray
    [.035, .075, .13] // Deep ocean
  ]],
  ['desert', [
    [.60, .46, .28], // Sand
    [.42, .29, .16], // Ochre
    [.76, .66, .47], // Pale beige
    [.24, .16, .085] // Rock brown
  ]]
]);

export function cleanLivery(value) {
  return CAMOUFLAGE_PALETTES.has(value) || value === 'total-black' ? value : 'base';
}

function mix(a, b, weight) {
  return a + (b - a) * weight;
}

function noise(x, y, z) {
  const corner = (x, y, z) => {
    const fract = v => v - Math.floor(v);
    const a = fract(x * .3183099 + .11) * 17;
    const b = fract(y * .3183099 + .37) * 17;
    const c = fract(z * .3183099 + .69) * 17;
    return fract(a * b * c * (a + b + c));
  };
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z);
  const smooth = v => v * v * (3 - 2 * v);
  const u = smooth(x - i), v = smooth(y - j), w = smooth(z - k);
  const slice = z => mix(
    mix(corner(i, j, z), corner(i + 1, j, z), u),
    mix(corner(i, j + 1, z), corner(i + 1, j + 1, z), u),
    v
  );
  return mix(slice(k), slice(k + 1), w);
}

// Approximate the same object-space pattern on the Canvas fallback's flat faces.
export function camouflageColorAt(points, palette) {
  const [x, y, z] = [.69, .94, .58].map((scale, axis) =>
    points.reduce((sum, point) => sum + point[axis], 0) * scale / points.length
  );
  const px = x + 11.9, py = y + 5.6, pz = z + 17.2;
  const patch = noise(px, py, pz) * .78 + noise(px * 2.15, py * 2.15, pz * 2.15) * .22;
  const mottling = noise(px * .82 + 4, py * .82 + 2, pz * .82 + 8);
  return palette[mottling > .715 ? 3 : patch > .665 ? 2 : patch > .485 ? 1 : 0];
}
