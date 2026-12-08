import Moment from 'moment'

export function formatDuration(ms) {
  if (ms < 1000) {
    return `${ms}ms`
  }

  const duration = Moment.duration(ms)
  const hours = duration.hours()
  const minutes = duration.minutes()
  const seconds = duration.seconds()

  let parts = []
  if (hours > 0) parts.push(`${hours}h`)
  if (minutes > 0 || hours > 0) parts.push(`${minutes}m`)
  if (seconds > 0 || (hours === 0 && minutes === 0)) parts.push(`${seconds}s`)

  return parts.join(' ')
}
