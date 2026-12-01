/**
 * Copy-deck placeholders such as "[PUBLIC EMAIL]" mark facts the team still
 * has to confirm. They stay in the content files so the team can see what is
 * missing, but they are never shown to visitors: a value that is only a
 * placeholder is treated as empty, and a placeholder inside a sentence is cut
 * out of it.
 */
const BRACKET = /\s*\[[^\]]*\]/g;

/** The value, or "" when it is empty or still a placeholder. */
export function known(value: string | null | undefined): string {
  if (!value) return "";
  return value.includes("[") ? "" : value;
}

/** The sentence with any placeholder removed, e.g. "reply [TIMEFRAME]." becomes "reply." */
export function withoutPlaceholders(value: string | null | undefined): string {
  return (value ?? "")
    .replace(BRACKET, "")
    .replace(/\s+([.,!?;:])/g, "$1")
    .trim();
}
