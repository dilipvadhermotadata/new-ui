import { getRootTranslator } from '@utils/get-module-translator'
import { executionStatusOptions } from '@/data/execution-status'

/**
 * Chart/list points for one statusdata map, in execution lifecycle order.
 * Every status is listed, zero counts included, so the legend always shows the full lifecycle.
 */
export function executionStatusPoints(statusdata = {}) {
  return executionStatusOptions().map((status) => ({
    key: status.key,
    name: status.text,
    y: statusdata[status.key] || 0,
    color: status.color,
  }))
}

// The analytics summaries list these three; every other status goes under "Other" and is broken down in a drawer.
export const PRIMARY_EXECUTION_STATUSES = ['successful', 'failed', 'installing']

export function groupExecutionStatusPoints(statusdata = {}) {
  const points = executionStatusPoints(statusdata)
  const other = points.filter((point) => !PRIMARY_EXECUTION_STATUSES.includes(point.key))
  return {
    primary: PRIMARY_EXECUTION_STATUSES.map((key) => points.find((point) => point.key === key)),
    other,
    // The server counts "other" itself.
    otherTotal: statusdata?.other || 0,
  }
}

// Chart series for the summary view: the three primary statuses plus one "Other" slice.
export function summaryExecutionStatusPoints(statusdata = {}) {
  const t = getRootTranslator()
  const { primary, otherTotal } = groupExecutionStatusPoints(statusdata)
  return [
    ...primary,
    {
      key: 'other',
      name: t('other'),
      y: otherTotal,
      color: 'var(--neutral-regular)',
    },
  ]
}
