import { useI18n } from '@/composables/useI18n'
import { colors, getTagStyleFromColor } from '@/utils/color'
import { usePreferenceComputed } from '@/state/preference/helpers'
import datetimeFilter from '@/filters/datetime.js'

// Shared label/colour formatting for every SSL certificate surface (tab, detail, upload
// preview, apply status, applied-to table) so the same certificate reads identically
// wherever it is shown.
export function useSslCertificateDisplay() {
  const { t, tc } = useI18n()
  const { theme } = usePreferenceComputed()

  const serviceTypeLabel = (serviceType) =>
    serviceType === 'web_server' ? tc('web_server') : tc('rdp_server')

  const formatDateTime = (value) => (value ? datetimeFilter(value) : '-')

  const tagStyle = (color) => getTagStyleFromColor(color, theme.value) || {}

  const daysBandColor = (daysBand) => {
    if (daysBand === 'green') return colors.success
    if (daysBand === 'amber') return colors.warning
    return colors.error
  }

  const daysBandTagStyle = (daysBand) => tagStyle(daysBandColor(daysBand))

  // `days_remaining` carries no placeholder in the language pack, so the count has to come
  // from `expires_in_days_count` / `expired_days_ago` instead.
  const expiryLabel = (daysRemaining) => {
    if (daysRemaining == null) return ''
    if (daysRemaining < 0) return t('expired_days_ago', { days: Math.abs(daysRemaining) })
    return t('expires_in_days_count', { count: daysRemaining })
  }

  return {
    serviceTypeLabel,
    formatDateTime,
    tagStyle,
    daysBandColor,
    daysBandTagStyle,
    expiryLabel,
  }
}
