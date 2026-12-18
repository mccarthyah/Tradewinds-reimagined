// Hand-drawn market miniatures. Broad colour fields stay legible at 24 px.
const icons = {
  salt: '<path fill="#b1d5de" d="M3 29L15 12l5 4 6-10 11 23-17 7Z"/><path fill="#fff8de" d="M3 29l12-17 1 14 10-20 2 18-12 7Z"/><path fill="#8599b2" d="M16 26l8-6 4 4-12 7Z"/>',
  grain: '<path fill="#f6ce76" d="M6 15Q8 8 13 9q6-10 11-2 8-2 10 9Z"/><path fill="#fbefd1" d="M3 16h34Q35 29 25 31v4H15v-4Q5 28 3 16Z"/><path fill="#458f94" d="M4 20h32l-2 4H6Zm11 11h10v4H15Z"/><path d="M11 12l3-1m4-2 2 2m5 1 3-1" fill="none"/>',
  leaf: '<path fill="#5daca0" d="M18 31Q6 32 4 13q17-1 14 18Z"/><path fill="#a5ca74" d="M15 30Q10 10 35 4q3 24-20 26Z"/><path d="M10 36L30 11M21 22l1-7m-2 10 9-4" fill="none"/>',
  thread: '<path fill="#974b68" d="M4 17L25 6q11-3 11 9v10L14 36 4 30Z"/><path fill="#f09988" d="M7 18L27 8q6-2 7 6L15 25Z"/><path fill="#f8c973" d="M14 14l4-2 9 7v10l-4 2V21Z"/><circle cx="10" cy="26" r="8" fill="#dc737a"/><circle cx="10" cy="26" r="3" fill="#ffd4a0"/>',
  bottle: '<path fill="#bd7740" d="M16 3h8v9l5 6v16Q20 38 11 34V18l5-6Z"/><path fill="#f6ca69" d="M15 5h10v4H15Z"/><path fill="#ffe5ad" d="M11 20h18v10H11Z"/><path fill="#a53426" d="M20 21l4 4-4 4-4-4Z"/><path stroke="#ffe3b0" d="M15 18l3-5"/>',
  pepper: '<path fill="#eb6643" d="M25 9Q37 15 24 28 14 38 3 33 16 29 17 18q0-8 8-9Z"/><path fill="#8bba65" d="M17 15q2-9 9-7l5-6 3 2-5 6q5 3 1 9l-5-5-3 3-1-4Z"/><path d="M22 18q-1 7-7 11" stroke="#ffd688" fill="none"/>',
  tusk: '<path fill="#fff0c2" d="M7 10L21 4Q39 25 8 37q15-15-1-27Z"/><path fill="#d39d59" d="M10 14L24 8l2 5-13 6Z"/><path fill="#be8061" d="M6 6Q22-1 21 5L7 11Z"/>',
  keg: '<path fill="#b3754b" d="M10 7h20q7 13 0 26-10 6-20 0Q3 20 10 7Z"/><path d="M15 8q-4 13 0 27m10 0q4-13 0-27" fill="none"/><ellipse fill="#d9a467" cx="20" cy="7" rx="11" ry="4"/><path fill="#7a969e" d="M7 12q13 4 26 0l1 5q-14 4-28 0Zm0 14q13 4 26 0l-1 5q-12 4-24 0Z"/>',
  rope: '<circle cx="17" cy="18" r="14" fill="#e9b966"/><circle cx="17" cy="18" r="9" fill="#bd8245"/><circle cx="17" cy="18" r="4" fill="#0c2830"/><path d="M17 4l2 5m9 0-5 3M8 18l-5-2m8 9-3 4m9-2 1 5m6-19q11 11-1 17" fill="none"/><path fill="#f1cc88" d="M14 25q5-6 13-2l10 9-4 4-9-8q-7-3-10-3Z"/>',
  relic: '<path fill="#ffc76f" d="M20 2l5 8 10-1-2 10 5 6-10 3-2 8-6-4-7 4-1-8-10-3 5-6L5 9l10 1Z"/><circle cx="20" cy="20" r="10" fill="#c77d32"/><path fill="#47c5ba" d="M20 11l7 9-7 9-7-9Z"/><path stroke="#fff9e3" d="M17 20l3-4"/>',
  pod: '<path fill="#ae573b" d="M6 32Q5 9 31 8q5 25-25 24Z"/><path d="M7 32Q12 14 30 9 25 27 7 32Zm24-24 4-5" fill="none" stroke="#f0aa61"/><path fill="#86b067" d="M30 8Q25 0 14 5q7 7 16 3Z"/>',
  pearl: '<path fill="#ba8297" d="M6 21Q-1 9 10 10q-1-7 7-5l3-2 4 2q7-2 7 5 10-1 3 11L20 31Z"/><path fill="#ecb39c" d="M3 23q17 5 34 0-2 14-17 12Q6 37 3 23Z"/><circle cx="20" cy="19" r="10" fill="#b7d1eb"/><circle cx="18" cy="17" r="7" stroke="none" fill="#f6efe0"/><circle cx="16" cy="15" r="3" stroke="none" fill="#fff"/>',
};

export function goodIcon(glyph, { size = 30 } = {}) {
  if (!Object.hasOwn(icons, glyph)) return '';
  return `<svg xmlns="http://www.w3.org/2000/svg" class="good-icon" viewBox="0 0 40 40" width="${size}" height="${size}" stroke="#081c24" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${icons[glyph]}</svg>`;
}
