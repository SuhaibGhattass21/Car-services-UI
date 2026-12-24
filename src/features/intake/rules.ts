export type Answer = 'yes' | 'no' | 'unknown' | 'na';
export const riskQuestions = ['starts', 'smoke', 'leak', 'hot', 'fuel_smell', 'road_hazard'] as const;
export type RiskKey = (typeof riskQuestions)[number];
export const answerKeys: Record<string, Answer> = { y: 'yes', n: 'no', u: 'unknown', a: 'na' };

/** A call needs an address, or a complete pin (both latitude and longitude). Photos are never required. */
export function hasPlace(p: { address: string; lat: string; lon: string }) {
  const num = (s: string) => s.trim() !== '' && Number.isFinite(Number(s));
  return p.address.trim() !== '' || (num(p.lat) && num(p.lon));
}

/** How many of the six risk questions have any answer. "Unknown" and "not applicable" count: they are answers. */
export const answeredCount = (answers: Partial<Record<RiskKey, Answer>>) =>
  riskQuestions.filter((q) => answers[q]).length;
