/**
 * Watches the frame rate and lowers `quality` when a device cannot keep up.
 * Battery savers cap every page at 30 frames a second, where fewer pixels do
 * not help. So if a step down changes nothing, quality returns to full.
 * Call it once per frame; it returns true when `quality` has changed.
 */
export function createPace() {
  let last = 0;
  let total = 0;
  let frames = 0;
  let before = 0;
  let settled = false;

  function pace(now) {
    const took = now - last;
    last = now;
    if (settled || took > 200) return false;
    total += took;
    if (++frames < 24) return false;
    const average = total / frames;
    total = frames = 0;
    if (before && average > before * 0.85) {
      settled = true;
      pace.quality = 1;
      return true;
    }
    if (average < 24 || pace.quality < 0.6) {
      settled = average < 24 && pace.quality < 1;
      return false;
    }
    before = average;
    pace.quality *= 0.75;
    return true;
  }
  pace.quality = 1;
  return pace;
}
