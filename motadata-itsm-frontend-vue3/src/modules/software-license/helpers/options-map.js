import { daysUntil, expiryTone } from '@components/overview/overview-helpers'
// Seat usage for the meta bar and the Overview's Utilization counter, computed in
// one place so the two can't disagree on the same license.

// `tone` feeds the Overview stat card; `color` the meta-row value.
const UTILIZATION_STATES = {
  healthy: { tone: 'success', color: 'var(--secondary-green)' },
  under_utilized: { tone: 'warning', color: 'var(--secondary-orange)' },
  over_utilized: { tone: 'error', color: 'var(--secondary-red)' },
}

/**
 * Allocated seats against purchased seats. `null` when the license type has no
 * purchase count to measure against (unlimited / enterprise / free).
 * The under/over limits are the record's own compliance settings, in percent.
 */
export function getLicenseUtilization(resource = {}) {
  const purchased = Number(resource.purchaseCount)
  if (!purchased) return null
  const percent = Math.round((Number(resource.allocationCount || 0) / purchased) * 100)
  let state = 'healthy'
  if (percent > 100) state = 'over_utilized'
  if (resource.compliance) {
    const { underUtilizationLimit: under, overUtilizationLimit: over } = resource
    if (over && percent > over) state = 'over_utilized'
    else if (under && percent < under) state = 'under_utilized'
  }
  return { percent, state, ...UTILIZATION_STATES[state] }
}

const EXPIRY_COLORS = { error: 'var(--secondary-red)', warning: 'var(--secondary-orange)' }

/**
 * The meta bar's License Expiry entry. `null` while the license is fine: the
 * prototype only surfaces it once expiry is within 30 days or already past.
 */
export function getLicenseExpiry(resource = {}) {
  const days = daysUntil(resource.expiryDate)
  if (days === null || days > 30) return null
  const state = days < 0 ? 'expired' : days === 0 ? 'today' : 'due_soon'
  return { days, state, color: EXPIRY_COLORS[expiryTone(days)] }
}
