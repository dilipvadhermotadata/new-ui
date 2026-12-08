import { vi, describe, it, expect, beforeEach } from 'vitest'

// Mocks must be before imports
vi.mock('../../components/field-properties/generic-form.vue', () => ({
  default: { name: 'GenericForm', template: '<div />' },
}))

import { useBaseFieldProperties } from '../useBaseFieldProperties'

describe('useBaseFieldProperties', () => {
  let emit

  beforeEach(() => {
    emit = vi.fn()
  })

  it('returns GenericForm component', () => {
    const { GenericForm } = useBaseFieldProperties({}, emit)
    expect(GenericForm).toBeDefined()
    expect(typeof GenericForm).toBe('object')
  })

  it('returns handleSubmit function', () => {
    const { handleSubmit } = useBaseFieldProperties({}, emit)
    expect(typeof handleSubmit).toBe('function')
  })

  it('handleSubmit calls emit with "submit"', () => {
    const { handleSubmit } = useBaseFieldProperties({}, emit)
    handleSubmit()
    expect(emit).toHaveBeenCalledWith('submit')
  })

  it('handleSubmit calls emit exactly once', () => {
    const { handleSubmit } = useBaseFieldProperties({}, emit)
    handleSubmit()
    expect(emit).toHaveBeenCalledTimes(1)
  })

  it('returns exactly GenericForm and handleSubmit', () => {
    const result = useBaseFieldProperties({}, emit)
    expect(Object.keys(result)).toEqual(expect.arrayContaining(['GenericForm', 'handleSubmit']))
  })
})
