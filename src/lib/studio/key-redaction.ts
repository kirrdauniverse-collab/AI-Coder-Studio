/* Kódstúdió — kulcs-redaktálás exporthoz, szervermentéshez és GitHub-pushhoz.
 * A valódi kulcsok csak a böngésző localStorage-ában élnek. Ha egy kulcs
 * mégis bekerülne projektkódba, asszetbe vagy metaadatba, az export és a
 * szervermentés nem viheti tovább. */

const SECRET_PATTERNS: RegExp[] = [
  /AIza[0-9A-Za-z_-]{20,}/g,
  /sk-or-v1-[0-9A-Za-z_-]{20,}/g,
  /sk-(?!or-v1-)[0-9A-Za-z_-]{20,}/g,
  /(?:ghp|gho|ghu|ghs|ghr)_[0-9A-Za-z]{20,}/g,
  /github_pat_[0-9A-Za-z_]{20,}/g,
  /hf_[0-9A-Za-z]{20,}/g,
  /xai-[0-9A-Za-z_-]{20,}/g,
];

export const REDACTED_SECRET = '[REDACTED_API_KEY]';

export function redactSecrets(text: string, exactValues: Iterable<string> = []): string {
  let out = String(text ?? '');
  const exact = [...exactValues]
    .filter((v) => typeof v === 'string' && v.length >= 8)
    .sort((a, b) => b.length - a.length);
  for (const value of exact) out = out.split(value).join(REDACTED_SECRET);
  for (const pattern of SECRET_PATTERNS) out = out.replace(pattern, REDACTED_SECRET);
  return out;
}

export function redactSecretValue<T>(value: T, exactValues: Iterable<string> = []): T {
  if (typeof value === 'string') return redactSecrets(value, exactValues) as T;
  if (Array.isArray(value)) return value.map((item) => redactSecretValue(item, exactValues)) as T;
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
      if (/^(api[_-]?key|apikey|secret|password|access[_-]?token|owner[_-]?token|token)$/i.test(key)) {
        out[key] = REDACTED_SECRET;
      } else {
        out[key] = redactSecretValue(item, exactValues);
      }
    }
    return out as T;
  }
  return value;
}
