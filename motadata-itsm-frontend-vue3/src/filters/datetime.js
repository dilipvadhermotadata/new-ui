import Moment from 'moment'
import { getCurrentUser } from '@utils/auth'
import { useOrganizationComputed } from '@/state/organization'

import(/* webpackChunkName: "utils" */ 'moment-timezone')

export default function datetime(value, format = 'ddd, MMM DD, YYYY hh:mm A', useTime = true) {
  if (!value) {
    return ''
  }
  const { organization } = useOrganizationComputed()
  const currentUser = getCurrentUser()
  const formatField = !useTime ? 'dateFormat' : 'dateTimeFormat'

  if ((organization.value || {})[formatField]) {
    format = (organization.value || {})[formatField]
  }
  if ((currentUser || {})[formatField]) {
    format = (currentUser || {})[formatField]
  }

  let timezone
  if (currentUser && currentUser.timezone) {
    timezone = currentUser.timezone
  }
  // If provided timezone is not a valid IANA zone, skip applying tz()
  if (Moment.tz && timezone && !Moment.tz.zone(timezone)) {
    timezone = undefined
  }
  if (Moment.isMoment(value)) {
    if (timezone) {
      return value.tz(timezone).format(format)
    }
    return value.format(format)
  }
  if (/^-?\d+$/.test(value)) {
    if (timezone) {
      return Moment.unix(value / 1000)
        .tz(timezone)
        .format(format)
    }
    return Moment.unix(value / 1000).format(format)
  }
  // Align with Vue 2 behavior: for non-numeric values, return as-is
  // This avoids applying tz() to arbitrary strings like 'IST'
  return value
}
