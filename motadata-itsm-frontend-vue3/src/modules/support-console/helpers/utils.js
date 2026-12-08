// Data Archiving / Data Purge ceilings. All three express the same physical duration (3600 days);
// years is 12 months = 360 days to match the backend's `days % 30` persistence convention.
export const DATA_ARCHIVING_MAX = { months: 120, days: 3600, years: 10 }

// Default so out-of-scope consumers (asset change log) keep their original, lower caps.
const LEGACY_MAX = { months: 24, days: 720 }

const DAYS_PER_UNIT = { days: 1, months: 30, years: 360 }

export function getValidationRulesForDurationBefore(unit, maxByUnit = LEGACY_MAX) {
  const max = maxByUnit[unit]
  if (max === undefined) {
    return {}
  }
  return { min_value: 1, max_value: max }
}

// FlotoEstimatedTimePicker skips its own conversion when `timeUnit` is bound, so forms must
// re-express the value themselves or a unit switch leaves the field in an invalid state.
export function convertDurationBetweenUnits(
  value,
  fromUnit,
  toUnit,
  maxByUnit = DATA_ARCHIVING_MAX
) {
  const numericValue = Number(value)
  if (!numericValue || isNaN(numericValue)) {
    return value
  }
  const from = DAYS_PER_UNIT[fromUnit]
  const to = DAYS_PER_UNIT[toUnit]
  if (from === undefined || to === undefined) {
    return value
  }
  const converted = Math.round((numericValue * from) / to)
  const max = maxByUnit[toUnit]
  return Math.min(Math.max(converted, 1), max === undefined ? converted : max)
}
