export function catalogSearchTitle(query: string): string {
  return query
    .replace(/^gta(?=$|\s|5\b|v\b)\s*/i, 'Grand Theft Auto ')
    .replace(/^grand theft auto 5\b/i, 'Grand Theft Auto V')
    .trim();
}
