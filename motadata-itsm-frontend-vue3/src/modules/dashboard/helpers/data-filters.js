import moment from 'moment-timezone'
import { getCurrentUser } from '@/utils/auth'

export function getDateRangeFromOption(option, tillCurrentTimestamp = false) {
  const currentUser = getCurrentUser()
  let timezone
  if (currentUser && currentUser.timezone) {
    timezone = currentUser.timezone
  }
  switch (option) {
    case 'today':
      return {
        startDate: moment().tz(timezone).startOf('day').utc().unix() * 1000,
        endDate: tillCurrentTimestamp
          ? moment().tz(timezone).utc().unix() * 1000
          : moment().tz(timezone).endOf('day').utc().unix() * 1000,
      }
    case 'last_7_days':
      return {
        startDate: moment().tz(timezone).subtract(6, 'days').startOf('day').utc().unix() * 1000,
        endDate: tillCurrentTimestamp
          ? moment().tz(timezone).utc().unix() * 1000
          : moment().tz(timezone).endOf('day').utc().unix() * 1000,
      }
    case 'last_15_days':
      return {
        startDate: moment().tz(timezone).subtract(14, 'days').startOf('day').utc().unix() * 1000,
        endDate: tillCurrentTimestamp
          ? moment().tz(timezone).utc().unix() * 1000
          : moment().tz(timezone).endOf('day').utc().unix() * 1000,
      }
    case 'last_30_days':
      return {
        startDate: moment().tz(timezone).subtract(29, 'days').startOf('day').utc().unix() * 1000,
        endDate: tillCurrentTimestamp
          ? moment().tz(timezone).utc().unix() * 1000
          : moment().tz(timezone).endOf('day').utc().unix() * 1000,
      }
    case 'last_1_hour':
      return {
        startDate: moment().tz(timezone).subtract(1, 'hours').startOf('hour').utc().unix() * 1000,
        endDate: moment().tz(timezone).endOf('hour').utc().unix() * 1000,
      }
    case 'last_2_hours':
      return {
        startDate: moment().tz(timezone).subtract(2, 'hours').startOf('hour').utc().unix() * 1000,
        endDate: moment().tz(timezone).endOf('hour').utc().unix() * 1000,
      }
    case 'last_4_hours':
      return {
        startDate: moment().tz(timezone).subtract(4, 'hours').startOf('hour').utc().unix() * 1000,
        endDate: moment().tz(timezone).endOf('hour').utc().unix() * 1000,
      }
    case 'this_week':
      return {
        startDate: moment().tz(timezone).isoWeekday(1).startOf('day').utc().unix() * 1000,
        endDate: moment().tz(timezone).isoWeekday(7).endOf('day').utc().unix() * 1000,
      }
    case 'this_month':
      return {
        startDate: moment().tz(timezone).startOf('month').utc().unix() * 1000,
        endDate: moment().tz(timezone).endOf('month').utc().unix() * 1000,
      }
    case 'last_week':
      // Previous completed calendar week (Mon 00:00 .. Sun 23:59) in user TZ
      return {
        startDate:
          moment().tz(timezone).subtract(1, 'weeks').isoWeekday(1).startOf('day').utc().unix() *
          1000,
        endDate:
          moment().tz(timezone).subtract(1, 'weeks').isoWeekday(7).endOf('day').utc().unix() * 1000,
      }
    case 'last_month':
      // Previous completed calendar month (1st 00:00 .. last-day 23:59) in user TZ
      return {
        startDate: moment().tz(timezone).subtract(1, 'months').startOf('month').utc().unix() * 1000,
        endDate: moment().tz(timezone).subtract(1, 'months').endOf('month').utc().unix() * 1000,
      }
    default:
      break
  }
}

/**
 * Time-range and auto-refresh choices, shared by the header pills and the custom-range
 * panel so the two can never drift apart. Callers pass their own `t` — these are plain
 * data, not a composable, and the panel builds its lists at setup time.
 */
export function getTimeRangeOptions(t) {
  return [
    { text: t('today'), key: 'today' },
    { text: t('last7days'), key: 'last_7_days' },
    { text: t('last15days'), key: 'last_15_days' },
    { text: t('last30days'), key: 'last_30_days' },
    { text: t('thisweek'), key: 'this_week' },
    { text: t('thismonth'), key: 'this_month' },
    { text: t('last_week'), key: 'last_week' },
    { text: t('last_month'), key: 'last_month' },
    { text: t('custom'), key: 'custom' },
  ]
}

export function getAutoRefreshOptions(t) {
  return [
    { text: t('none'), key: 0 },
    ...[5, 10, 15, 20, 30].map((minutes) => ({
      text: t('duration_minutes', { minutes }),
      key: minutes,
    })),
  ]
}
