/**
 * Escape a value for safe use in Airtable filterByFormula strings.
 * Airtable uses single quotes for string literals; single quotes within
 * the value must be doubled to prevent formula injection.
 *
 * @param {string} value — the raw value to escape
 * @returns {string} — the escaped value (without surrounding quotes)
 */
export function escapeFormulaValue(value) {
  if (value == null) return '';
  return String(value).replace(/'/g, "''");
}
