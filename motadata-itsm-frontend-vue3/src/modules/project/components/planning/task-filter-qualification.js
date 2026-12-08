import { useRoute } from 'vue-router'
import Constants from '@/constants'
import { usePersistedSearch } from '@/composables/usePersistedSearch'
import { buildRelationalQualificationStructure } from '@/data/qualification'

// Quick filters are expressed as ordinary task search-bar params so they render as chips.
// Overdue uses the server `overdue` variable, which resolves to `0 < endTime <= now`.
export function buildQuickFilterQualification(filterKey, milestoneId) {
  switch (filterKey) {
    case 'task':
      return buildRelationalQualificationStructure(
        'task.taskTypeId',
        'not_in',
        [milestoneId],
        'long'
      )
    case 'milestone':
      return buildRelationalQualificationStructure('task.taskTypeId', 'in', [milestoneId], 'long')
    case 'unassigned':
      return buildRelationalQualificationStructure('task.technicianId', 'in', [0], 'long')
    case 'overdue':
      return buildRelationalQualificationStructure('task.endTime', 'equal', 'overdue', 'variable')
    default:
      return undefined
  }
}

// `notifyBeforeHours` is persisted in MILLISECONDS despite its name
// (V7__template.java:312 applies FlotoTimeUnit.HOURS.toMillis). The search bar has no
// unit-aware input type, so the param is labelled in hours and scaled here. Left
// unconverted the filter matches tasks notifying N milliseconds ahead — zero rows, no error.
const HOUR_MS = 3600000
const NOTIFY_BEFORE_PARAM = 'notifyBeforeHours'

// Param keys arrive as `task.notifyBeforeHours` (PropertyOperandRest) or bare
// `notifyBeforeHours` (DbOperandRest); match the trailing segment so either resolves.
const isNotifyBeforeOperand = (leftOperand) => {
  const key = (leftOperand || {}).key
  if (typeof key !== 'string') {
    return false
  }
  return key.split('.').pop() === NOTIFY_BEFORE_PARAM
}

const scaleHoursToMs = (value) => {
  if (Array.isArray(value)) {
    return value.map(scaleHoursToMs)
  }
  if (value === null || value === undefined || value === '') {
    return value
  }
  const numeric = Number(value)
  return Number.isFinite(numeric) ? numeric * HOUR_MS : value
}

const convertNode = (node) => {
  if (!node || typeof node !== 'object') {
    return node
  }

  if (Array.isArray(node.quals)) {
    return { ...node, quals: node.quals.map(convertNode) }
  }

  let converted = node
  const descend = (key) => {
    if (converted[key]) {
      converted = { ...converted, [key]: convertNode(converted[key]) }
    }
  }
  descend('leftQualification')
  descend('rightQualification')
  descend('childQualification')

  // Unary operators (is_blank / is_not_blank) carry no rightOperand.
  const rightOperand = converted.rightOperand
  if (isNotifyBeforeOperand(converted.leftOperand) && rightOperand && rightOperand.value) {
    converted = {
      ...converted,
      rightOperand: {
        ...rightOperand,
        value: { ...rightOperand.value, value: scaleHoursToMs(rightOperand.value.value) },
      },
    }
  }

  return converted
}

export function isEmptyQualification(qualification) {
  return !qualification || !(qualification.quals || []).length
}

/**
 * Normalises the qualification emitted by FlotoSearchBar for the planning-task endpoint:
 * an empty filter collapses to `undefined` so the request body is `{}`, and every
 * `notifyBeforeHours` value is converted from hours to milliseconds.
 *
 * Returns a new tree — the argument is the live emit payload and must not be mutated, or
 * the value would be re-scaled on each subsequent evaluation.
 */
export function normalizeTaskFilterQualification(qualification) {
  if (isEmptyQualification(qualification)) {
    return undefined
  }
  return convertNode(qualification)
}

/**
 * The planning search kept per project across redirects (Planning tab <-> Edit Planning).
 * Pages start their task list from `qualification`, so the list fetches once, already filtered.
 * @returns {{ searchKey: string, search: object|undefined, qualification: object|undefined }}
 *   `search` as the search bar emits it; `qualification` request-ready.
 */
export function useKeptPlanningSearch() {
  const searchKey = `${Constants.TASK}_planning_${useRoute().params.id}`
  const search = usePersistedSearch(Constants.TASK, { key: searchKey })
  return { searchKey, search, qualification: normalizeTaskFilterQualification(search) }
}
