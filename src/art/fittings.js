// Original inventory miniatures, baked for Godot by tools/draw-art.mjs.
const shapes = {
  brass_astrolabe: '<circle cx="32" cy="34" r="19"/><circle cx="32" cy="34" r="13" fill="#123a40"/><path d="M32 7v8m-12 28 24-18m-12-5v28" fill="none" stroke="#d8b768"/>',
  bosun_whistle: '<path d="M9 36h21l12-13 12 6-6 16H14z"/><circle cx="41" cy="35" r="5" fill="#123a40"/>',
  salt_medallion: '<circle cx="32" cy="35" r="18"/><circle cx="32" cy="14" r="5"/><path d="m32 22 10 13-10 13-10-13z" fill="#f2e6c9"/>',
  pearl_compass: '<rect x="11" y="11" width="42" height="42" rx="9"/><circle cx="32" cy="32" r="16" fill="#f2e6c9"/><path d="m42 21-6 15-14 7 6-15z" fill="#c65f3f"/>',
  drowned_crown: '<path d="m10 19 12 9 10-14 10 14 12-9-5 26H15z"/><path d="M15 39h34v7H15z" fill="#c65f3f"/><circle cx="32" cy="33" r="4" fill="#6f9a8d"/>',
  saint_anchor: '<circle cx="32" cy="14" r="5" fill="none"/><path d="M32 19v31M21 25h22M12 34q0 15 20 16 20-1 20-16M8 38l4-8 7 5m26 0 7-5 4 8" fill="none" stroke="#d8b768" stroke-width="4"/>',
  copper: '<path d="M9 21h46L44 47H20z" fill="#bb744b"/><path d="M14 31h36M18 39h29M24 21l2 10m14-10-2 10m-6 0v8" fill="none"/>',
  doubled: '<rect x="10" y="23" width="42" height="23" rx="2" fill="#a56745"/><rect x="15" y="17" width="42" height="23" rx="2"/><path d="M20 25q14-5 30 0M19 33h32" fill="none"/>',
  longnines: '<path d="M15 33h22l5 13H11z" fill="#bb744b"/><path d="m10 24 43-8 3 10-43 8z" fill="#6f9a8d"/><circle cx="20" cy="45" r="6"/><circle cx="36" cy="45" r="6"/>',
  quarter: '<path d="M9 19v31m46-31v31M9 27q23 28 46 0l-5 17q-18 15-36 0z" fill="#f2e6c9"/><path d="M18 38q14 13 28 0" fill="none"/>',
  storeroom: '<path d="M10 23h44v26H10z"/><path d="m10 23 7-8h30l7 8z" fill="#bb744b"/><path d="M19 23v26m26-26v26m-35-13h44" fill="none"/><rect x="28" y="30" width="8" height="9" fill="#f2e6c9"/>',
  colors: '<path d="M15 53V11m0 3h38l-9 9 9 9H15" fill="#c65f3f"/><path d="M15 32h32l-8 7 8 7H15" fill="#6f9a8d"/><path d="m32 17 4 6-4 6-4-6z" fill="#f2e6c9"/>',
};

export function fittingIcon(id) {
  if (!Object.hasOwn(shapes, id)) return '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 64 64"><rect x="2" y="2" width="60" height="60" rx="12" fill="#123a40" stroke="#496b65"/><g fill="#d8b768" stroke="#06161b" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">${shapes[id]}</g></svg>`;
}
