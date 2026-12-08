// Shared origin classification for workflow value inputs.
// Keep this the single source of truth: SelectorCombo and every action input that
// reloads into a direct / reference / expression slot must agree on the same rules.

/**
 * Classify a value by the shape the reference/expression pickers emit.
 * Expression checks come first: `$.ExpressionValueRest.` also contains `$.`.
 * @param {*} val
 * @returns {'expression'|'reference'|'direct'}
 */
export function originOfValue(val) {
  if (val && typeof val === 'object' && val.expression) return 'expression'
  if (typeof val === 'string' && val.includes('$.ExpressionValueRest.')) return 'expression'
  if (typeof val === 'string' && val.trimStart().startsWith('#')) return 'expression'
  if (typeof val === 'string' && val.indexOf('$.') >= 0) return 'reference'
  // A single reference under a multi-value operator arrives array-wrapped.
  if (Array.isArray(val) && typeof val[0] === 'string' && val[0].indexOf('$.') >= 0)
    return 'reference'
  return 'direct'
}
