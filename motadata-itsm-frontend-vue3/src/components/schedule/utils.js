export function getValidationRulesForIntervalTime(unit) {
  switch (unit) {
    case 'hours':
      return { min_value: 1, max_value: 23 }
    case 'days':
      return { min_value: 1, max_value: 365 }
  }
  return {}
}
