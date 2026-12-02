// Christmas season in the visitor's own time: countdown from 1 Dec, "Merry Christmas" 25–31 Dec, off otherwise.
// ?xmas=countdown|merry|off forces a mode (for checking the header any time of year).
export function season(now = new Date()) {
  const forced = new URLSearchParams(location.search).get('xmas');
  if (['countdown', 'merry', 'off'].includes(forced)) return forced;
  if (now.getMonth() !== 11) return 'off';
  return now.getDate() >= 25 ? 'merry' : 'countdown';
}
