// Normalize a user-defined dropdown option into { key, value, text }.
// A plain string collapses to value === label (legacy behavior). An object
// keeps value and label separate so a stable value (e.g. English) can back a
// localized label — see the localized-label form-rule pattern.
//
// Kept as a dependency-free leaf module: it is imported by useFormField and the
// dropdown field components, so any transitive import here would create a cycle.
export const normalizeDropdownOption = (option) => {
  if (option !== null && typeof option === 'object') {
    const value = 'value' in option ? option.value : option.key
    const text = option.text ?? option.label ?? value
    return { key: value, value, text }
  }
  return { key: option, value: option, text: option }
}
