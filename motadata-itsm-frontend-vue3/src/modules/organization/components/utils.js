function getSessionDurationRules(unit, maxDays) {
  switch (unit) {
    case 'days':
      return { min_value: 1, max_value: maxDays }
    case 'hours':
      return { min_value: 1, max_value: maxDays * 24 }
    case 'minutes':
      return { min_value: 10, max_value: maxDays * 24 * 60 }
  }
  return {}
}

export const getValidationRulesForSessionTimeOutUnit = (unit) => getSessionDurationRules(unit, 180)

export const getValidationRulesForSessionIdleTimeOutUnit = (unit) =>
  getSessionDurationRules(unit, 15)

export function getValidationRulesForReminderInterval(unit) {
  switch (unit) {
    case 'hours':
      return { min_value: 1, max_value: 23 }
    case 'days':
      return { min_value: 1, max_value: 365 }
  }
  return {}
}

export function getValidationRulesForDuration(unit) {
  switch (unit) {
    case 'minutes':
      return { min_value: 1, max_value: 525600 }
    case 'hours':
      return { min_value: 1, max_value: 8760 }
    case 'days':
      return { min_value: 1, max_value: 365 }
    case 'months':
      return { min_value: 1, max_value: 12 }
  }
  return {}
}

export function getValidationRulesForattachmentURLExpiryTimeInterval(unit) {
  switch (unit) {
    case 'days':
      return { min_value: 1, max_value: 30 }
    case 'months':
      return { min_value: 1, max_value: 12 }
  }
  return {}
}
