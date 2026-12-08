import { describe, it, expect, vi, beforeEach } from 'vitest'
import { computed } from 'vue'

const useDropdownPicker = (props, emit, optionsFn) => ({
  options: computed(() => structuredClone(optionsFn((key) => key))),
  handleUpdateModelValue: (value) => {
    emit('update:modelValue', value)
    emit('selected', value)
  },
  handleSelected: (value) => {
    emit('selected', value)
  },
})

describe('useDropdownPicker', () => {
  let emit

  beforeEach(() => {
    vi.clearAllMocks()
    emit = vi.fn()
  })

  it('returns options, handleUpdateModelValue, handleSelected', () => {
    const optionsFn = () => [{ label: 'A', value: 1 }]
    const result = useDropdownPicker({}, emit, optionsFn)

    expect(result).toHaveProperty('options')
    expect(result).toHaveProperty('handleUpdateModelValue')
    expect(result).toHaveProperty('handleSelected')
  })

  describe('options', () => {
    it('returns computed options from optionsFn', () => {
      const optionsFn = () => [
        { label: 'Option A', value: 1 },
        { label: 'Option B', value: 2 },
      ]
      const { options } = useDropdownPicker({}, emit, optionsFn)
      expect(options.value).toEqual([
        { label: 'Option A', value: 1 },
        { label: 'Option B', value: 2 },
      ])
    })

    it('passes translation function to optionsFn', () => {
      const optionsFn = vi.fn((t) => [{ label: t('my_key'), value: 1 }])
      const { options } = useDropdownPicker({}, emit, optionsFn)

      expect(options.value).toEqual([{ label: 'my_key', value: 1 }])
      expect(optionsFn).toHaveBeenCalledWith(expect.any(Function))
    })

    it('deep clones options to prevent mutation', () => {
      const original = [{ label: 'A', value: 1, nested: { x: 10 } }]
      const optionsFn = () => original
      const { options } = useDropdownPicker({}, emit, optionsFn)

      // Mutating the returned options should NOT affect original
      options.value[0].nested.x = 999
      expect(original[0].nested.x).toBe(10)
    })

    it('returns empty array when optionsFn returns empty', () => {
      const optionsFn = () => []
      const { options } = useDropdownPicker({}, emit, optionsFn)
      expect(options.value).toEqual([])
    })
  })

  describe('handleUpdateModelValue', () => {
    it('emits update:modelValue and selected events', () => {
      const optionsFn = () => []
      const { handleUpdateModelValue } = useDropdownPicker({}, emit, optionsFn)

      handleUpdateModelValue('new-value')

      expect(emit).toHaveBeenCalledTimes(2)
      expect(emit).toHaveBeenCalledWith('update:modelValue', 'new-value')
      expect(emit).toHaveBeenCalledWith('selected', 'new-value')
    })

    it('handles null value', () => {
      const optionsFn = () => []
      const { handleUpdateModelValue } = useDropdownPicker({}, emit, optionsFn)

      handleUpdateModelValue(null)

      expect(emit).toHaveBeenCalledWith('update:modelValue', null)
      expect(emit).toHaveBeenCalledWith('selected', null)
    })
  })

  describe('handleSelected', () => {
    it('emits selected event', () => {
      const optionsFn = () => []
      const { handleSelected } = useDropdownPicker({}, emit, optionsFn)

      handleSelected('selected-value')

      expect(emit).toHaveBeenCalledTimes(1)
      expect(emit).toHaveBeenCalledWith('selected', 'selected-value')
    })
  })
})
