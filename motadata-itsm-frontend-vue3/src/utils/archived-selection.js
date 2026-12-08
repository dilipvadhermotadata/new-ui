// A deleted custom field is either gone from the options, or flagged `isArchivedField`
// by a screen that builds its options from the saved conditions (Wait Until).
export function isMissingCustomField(condition, options) {
  if (!condition?.qualification) return false
  const option = (options || []).find((o) => o.value === condition.qualification)
  if (option) return Boolean(option.isArchivedField)
  return condition.operandType === 'customField' && options?.length > 0
}
