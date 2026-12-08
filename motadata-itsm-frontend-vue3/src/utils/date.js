import Moment from './moment'
import datetime from '@/filters/datetime'
import { getRootTranslator } from './get-module-translator'

const __tc = getRootTranslator()

/**
 * Format a datetime value using Moment.
 * - Accepts numbers (ms), digit strings, ISO strings, or Moment instances.
 * - Returns an empty string if value is falsy.
 */
export function formatDateTime(value, format = 'ddd, MMM DD, YYYY hh:mm A') {
  if (!value && value !== 0) {
    return ''
  }

  // Handle Moment instance
  if (Moment.isMoment(value)) {
    return value.format(format)
  }

  // Handle numbers or digit strings as epoch milliseconds
  if (typeof value === 'number' || (typeof value === 'string' && /^-?\d+$/.test(value))) {
    const ms = Number(value)
    // Convert ms to seconds for Moment.unix
    return Moment.unix(ms / 1000).format(format)
  }

  // Fallback for ISO or date-like strings
  return Moment(value).format(format)
}

/**
 * Format a date-only value (no time) using the provided format.
 */
export function formatDate(value, format = 'ddd, MMM DD, YYYY') {
  return formatDateTime(value, format)
}

/**
 * Format a relative date for display in UI (Today, Yesterday, Weekday, or Full Date).
 * @param {number|string|Moment} timestamp - The timestamp to format
 * @param {Object} options - Formatting options
 * @param {boolean} options.showTimeForToday - If true, show time for today instead of "Today"
 * @param {boolean} options.shortWeekday - If true, use short weekday (Mon) instead of full (Monday)
 * @returns {string} Formatted relative date string
 */
export function formatRelativeDate(timestamp, options = {}) {
  // Return empty for falsy values (null, undefined, 0, empty string)
  if (!timestamp && timestamp !== 0) return ''

  const { showTimeForToday = false, shortWeekday = false } = options

  let date
  // Handle unix timestamp in seconds vs milliseconds
  if (typeof timestamp === 'number') {
    if (timestamp < 1e12) {
      date = Moment.unix(timestamp)
    } else {
      date = Moment(timestamp)
    }
  } else if (typeof timestamp === 'string' && timestamp.trim()) {
    date = Moment(timestamp)
  } else if (Moment.isMoment(timestamp)) {
    date = timestamp
  } else {
    // Unknown format or empty - return empty
    return ''
  }

  // Invalid date check
  if (!date.isValid()) return ''

  if (date.isSame(Moment(), 'day')) {
    return showTimeForToday ? date.format('LT') : __tc('today')
  } else if (date.isSame(Moment().subtract(1, 'day'), 'day')) {
    return __tc('yesterday')
  } else if (date.isAfter(Moment().startOf('week'))) {
    return date.format(shortWeekday ? 'ddd' : 'dddd')
  } else {
    // Use app's standard datetime filter for consistent user/org formatting
    return datetime(date.valueOf(), undefined, false)
  }
}
