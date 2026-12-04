/**
 * Grounding guard for generated text: every number the model writes must
 * already exist in the source facts. Catches invented specifications
 * ("weighs 12 kg") and invented statistics.
 */
const NUMBER = /\d+(?:[.,]\d+)?/g;

export function normaliseNumber(raw: string): string {
  const n = Number(raw.replace(",", "."));
  return Number.isFinite(n) ? String(n) : raw;
}

export function numbersIn(text: string): Set<string> {
  return new Set((text.match(NUMBER) ?? []).map(normaliseNumber));
}

export function inventedNumbers(generated: string, sources: string[]): string[] {
  const allowed = new Set<string>();
  for (const s of sources) for (const n of numbersIn(s)) allowed.add(n);
  return [...numbersIn(generated)].filter((n) => !allowed.has(n));
}

export function isGrounded(generated: string, sources: string[]): boolean {
  return inventedNumbers(generated, sources).length === 0;
}
