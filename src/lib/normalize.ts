/**
 * Company name normalization.
 * Strips suffixes (from right side), punctuation, and normalizes case for matching.
 */

const SUFFIXES = new Set([
  "inc",
  "incorporated",
  "llc",
  "ltd",
  "limited",
  "corp",
  "corporation",
  "co",
  "company",
  "plc",
  "gmbh",
  "ag",
  "sa",
  "nv",
  "group",
  "holdings",
  "technologies",
  "technology",
  "labs",
  "studios",
  "software",
  "solutions",
  "services",
  "consulting",
  "partners",
  "systems",
  "international",
  "global",
  "worldwide",
  "enterprises",
]);

// Abbreviation patterns removed before word splitting
// Each uses (?!\w) to avoid matching inside longer words (e.g. Corp in Corporation)
const ABBREVIATION_PATTERNS = [
  /\bL\.L\.C\.?(?!\w)/gi,
  /\bP\.L\.C\.?(?!\w)/gi,
  /\bS\.A\.?(?!\w)/gi,
  /\bN\.V\.?(?!\w)/gi,
  /\bInc\.?(?!\w)/gi,
  /\bLtd\.?(?!\w)/gi,
  /\bCorp\.?(?!\w)/gi,
  /\bCo\.(?=\s|$)/gi,
];

export function normalizeCompanyName(name: string): string {
  if (!name) return "";

  let normalized = name.trim();

  // Remove abbreviation patterns first (case-insensitive)
  for (const pattern of ABBREVIATION_PATTERNS) {
    normalized = normalized.replace(pattern, " ");
  }

  normalized = normalized.toLowerCase();

  // Remove common punctuation (including &)
  normalized = normalized.replace(/[.,\-–—'"()[\]{}&]/g, " ");

  // Remove "the " prefix
  normalized = normalized.replace(/^the\s+/, "");

  // Split into words
  const words = normalized.split(/\s+/).filter((w) => w.length > 0);

  if (words.length === 0) return "";

  // Strip suffix words from the RIGHT side only (keep at least 1 word)
  let end = words.length;
  while (end > 1 && SUFFIXES.has(words[end - 1])) {
    end--;
  }

  const result = words.slice(0, end).join(" ");
  return result.replace(/\s+/g, " ").trim();
}

/**
 * Check if two company names match (normalized comparison).
 */
export function companiesMatch(a: string, b: string): boolean {
  if (!a || !b) return false;
  const na = normalizeCompanyName(a);
  const nb = normalizeCompanyName(b);
  if (na === nb) return true;
  // Also check if one contains the other (for "Google" vs "Google Cloud")
  return na.includes(nb) || nb.includes(na);
}
