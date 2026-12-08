import { describe, it, expect, vi } from 'vitest'

const persisted = vi.hoisted(() => ({ search: undefined }))
vi.mock('vue-router', () => ({ useRoute: () => ({ params: { id: '7' } }) }))
vi.mock('@/composables/usePersistedSearch', () => ({
  usePersistedSearch: vi.fn(() => persisted.search),
}))

import { usePersistedSearch } from '@/composables/usePersistedSearch'
import {
  isEmptyQualification,
  normalizeTaskFilterQualification,
  buildQuickFilterQualification,
  useKeptPlanningSearch,
} from '../task-filter-qualification'

const leaf = (key, value, type = 'LongValueRest') => ({
  type: 'RelationalQualificationRest',
  leftOperand: { type: 'PropertyOperandRest', key },
  operator: 'equal',
  rightOperand: { type: 'ValueOperandRest', value: { type, value } },
})

const flat = (...quals) => ({ type: 'FlatQualificationRest', quals })

const valueOf = (qual, index = 0) => qual.quals[index].rightOperand.value.value

describe('task-filter-qualification', () => {
  describe('isEmptyQualification', () => {
    it.each([
      ['undefined', undefined],
      ['null', null],
      ['empty quals', flat()],
      ['missing quals', { type: 'FlatQualificationRest' }],
    ])('treats %s as empty', (_label, input) => {
      expect(isEmptyQualification(input)).toBe(true)
    })

    it('treats a populated qualification as non-empty', () => {
      expect(isEmptyQualification(flat(leaf('task.completion', 50)))).toBe(false)
    })
  })

  describe('normalizeTaskFilterQualification — notifyBeforeHours hours -> ms', () => {
    // T-1: the explicit conversion assertion. 2 hours must reach the wire as 7200000 ms,
    // otherwise the filter matches tasks notifying 2ms ahead and silently returns nothing.
    it('converts 2 hours to 7200000 milliseconds', () => {
      const result = normalizeTaskFilterQualification(flat(leaf('task.notifyBeforeHours', 2)))
      expect(valueOf(result)).toBe(7200000)
    })

    it('converts a numeric string value', () => {
      const result = normalizeTaskFilterQualification(flat(leaf('task.notifyBeforeHours', '3')))
      expect(valueOf(result)).toBe(10800000)
    })

    // T-2: the input is the live emit payload — mutating it would re-scale by 3.6M on every
    // subsequent evaluation, and the chip the user sees would explode.
    it('does not mutate the input qualification', () => {
      const input = flat(leaf('task.notifyBeforeHours', 2))
      const result = normalizeTaskFilterQualification(input)
      expect(valueOf(input)).toBe(2)
      expect(result).not.toBe(input)
    })

    // T-3: the `between` operator carries an array value.
    it('converts each element of a between-operator array', () => {
      const between = {
        ...leaf('task.notifyBeforeHours', [1, 3], 'ListLongValueRest'),
        operator: 'between',
      }
      const result = normalizeTaskFilterQualification(flat(between))
      expect(valueOf(result)).toEqual([3600000, 10800000])
    })

    // T-9: still works if the operand is emitted as a bare DbOperandRest key.
    it('matches a bare notifyBeforeHours key', () => {
      const bare = {
        ...leaf('notifyBeforeHours', 2),
        leftOperand: { type: 'DbOperandRest', key: 'notifyBeforeHours' },
      }
      const result = normalizeTaskFilterQualification(flat(bare))
      expect(valueOf(result)).toBe(7200000)
    })

    // T-10
    it('descends into nested qualifications', () => {
      const nested = {
        type: 'BinaryQualificationRest',
        operator: 'and',
        leftQualification: leaf('task.notifyBeforeHours', 2),
        rightQualification: leaf('task.completion', 50, 'DoubleValueRest'),
      }
      const result = normalizeTaskFilterQualification(flat(nested))
      const branch = result.quals[0]
      expect(branch.leftQualification.rightOperand.value.value).toBe(7200000)
      expect(branch.rightQualification.rightOperand.value.value).toBe(50)
    })
  })

  describe('normalizeTaskFilterQualification — everything else is untouched', () => {
    // T-4
    it('leaves other params alone', () => {
      const input = flat(
        leaf('task.completion', 50, 'DoubleValueRest'),
        leaf('task.duration', 3, 'DoubleValueRest')
      )
      const result = normalizeTaskFilterQualification(input)
      expect(valueOf(result, 0)).toBe(50)
      expect(valueOf(result, 1)).toBe(3)
    })

    it('scales only the notifyBeforeHours leaf in a mixed qualification', () => {
      const result = normalizeTaskFilterQualification(
        flat(leaf('task.completion', 50, 'DoubleValueRest'), leaf('task.notifyBeforeHours', 2))
      )
      expect(valueOf(result, 0)).toBe(50)
      expect(valueOf(result, 1)).toBe(7200000)
    })

    // T-7: unary operators carry no rightOperand.
    it('passes a UnaryQualificationRest through without throwing', () => {
      const unary = {
        type: 'UnaryQualificationRest',
        leftOperand: { type: 'PropertyOperandRest', key: 'task.notifyBeforeHours' },
        operator: 'is_blank',
      }
      const result = normalizeTaskFilterQualification(flat(unary))
      expect(result.quals[0]).toEqual(unary)
    })

    // T-8: never put NaN on the wire.
    it.each([
      ['null', null],
      ['empty string', ''],
      ['non-numeric', 'abc'],
    ])('leaves a %s notifyBeforeHours value as-is', (_label, value) => {
      const result = normalizeTaskFilterQualification(flat(leaf('task.notifyBeforeHours', value)))
      expect(valueOf(result)).toBe(value)
    })

    it('tolerates a leaf with no leftOperand', () => {
      const orphan = { type: 'RelationalQualificationRest', operator: 'equal' }
      expect(() => normalizeTaskFilterQualification(flat(orphan))).not.toThrow()
    })
  })

  describe('normalizeTaskFilterQualification — empty collapses to undefined', () => {
    // T-5 / T-6: the request body must be `{}` for "no filter", not an empty wrapper.
    it.each([
      ['an empty quals array', flat()],
      ['undefined', undefined],
      ['null', null],
    ])('returns undefined for %s', (_label, input) => {
      expect(normalizeTaskFilterQualification(input)).toBeUndefined()
    })
  })

  describe('buildQuickFilterQualification', () => {
    const list = (value) => ({
      type: 'ValueOperandRest',
      value: { type: 'ListLongValueRest', value },
    })
    it.each([
      ['task', 'task.taskTypeId', 'not_in', list([9])],
      ['milestone', 'task.taskTypeId', 'in', list([9])],
      ['unassigned', 'task.technicianId', 'in', list([0])],
      ['overdue', 'task.endTime', 'equal', { type: 'VariableOperandRest', value: 'overdue' }],
    ])('maps "%s" to a %s search-bar criterion', (filterKey, key, operator, rightOperand) => {
      expect(buildQuickFilterQualification(filterKey, 9)).toEqual({
        type: 'RelationalQualificationRest',
        leftOperand: { type: 'PropertyOperandRest', key },
        operator,
        rightOperand,
      })
    })

    it('returns undefined for "all"', () => {
      expect(buildQuickFilterQualification('all', 9)).toBeUndefined()
    })
  })

  describe('useKeptPlanningSearch', () => {
    it('reads the search kept for this project under its own key', () => {
      persisted.search = undefined
      expect(useKeptPlanningSearch()).toEqual({
        searchKey: 'task_planning_7',
        search: undefined,
        qualification: undefined,
      })
      expect(usePersistedSearch).toHaveBeenCalledWith('task', { key: 'task_planning_7' })
    })

    it('returns the kept search as the bar emits it and request-ready', () => {
      persisted.search = flat(leaf('task.notifyBeforeHours', 2))
      const { search, qualification } = useKeptPlanningSearch()
      expect(search).toBe(persisted.search)
      expect(qualification).toEqual(normalizeTaskFilterQualification(persisted.search))
      expect(valueOf(qualification)).toBe(2 * 3600000)
    })
  })
})
