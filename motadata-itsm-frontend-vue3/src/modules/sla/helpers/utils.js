/**
 * @TODO response time validation
 * minutes - min:10, max:525600
 * hours - min:1, max:8760
 * days - min:1, max:365
 * months - min:1, max:12
 *
 * @TODO escalation time validation
 * minutes - min:5, max:43200
 * hours - min:1, max:720
 * days - min:1, max:30
 **/
import Constants from '@constants'

export function getValidationRulesForResponseTime(unit) {
  switch (unit) {
    case 'minutes':
      return { min_value: 5, max_value: 525600 }
    case 'hours':
      return { min_value: 1, max_value: 8760 }
    case 'days':
      return { min_value: 1, max_value: 365 }
    case 'months':
      return { min_value: 1, max_value: 12 }
  }
  return {}
}

export function getValidationRulesForEscalationTime(unit) {
  switch (unit) {
    case 'minutes':
      return { min_value: 5, max_value: 43200 }
    case 'hours':
      return { min_value: 1, max_value: 720 }
    case 'days':
      return { min_value: 1, max_value: 30 }
    case 'percentage':
      return { min_value: 1, max_value: 100 }
  }
  return {}
}

export function getValidationRulesForIntervalTime(unit) {
  switch (unit) {
    case 'minutes':
      return { min_value: 10, max_value: 14400 }
    case 'hours':
      return { min_value: 1, max_value: 240 }
    case 'days':
      return { min_value: 1, max_value: 10 }
  }
  return {}
}

export function getValidationRulesForLoggingRange(unit) {
  switch (unit) {
    case 'km':
      return { min_value: 0.1, max_value: 100 }
    case 'miles':
      return { min_value: 0.1, max_value: 100 }
  }
  return {}
}

export const availableModules = [
  Constants.REQUEST,
  Constants.PROBLEM,
  Constants.CHANGE,
  Constants.RELEASE,
]
