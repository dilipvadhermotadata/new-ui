import { describe, it, expect, vi } from 'vitest'

vi.mock('../../components/brain-properties/forms/brain-form.vue', () => ({
  default: { template: '<div />', name: 'BrainForm' },
}))

import { useBaseBrainProperties, baseBrainProps } from '../base-brain-properties'

describe('base-brain-properties', () => {
  describe('useBaseBrainProperties', () => {
    it('returns handleSubmit function and BrainForm component', () => {
      const emit = vi.fn()
      const result = useBaseBrainProperties(emit)
      expect(typeof result.handleSubmit).toBe('function')
      expect(result.BrainForm).toBeDefined()
    })

    it('handleSubmit calls emit with submit', () => {
      const emit = vi.fn()
      const { handleSubmit } = useBaseBrainProperties(emit)
      handleSubmit()
      expect(emit).toHaveBeenCalledWith('submit')
    })

    it('handleSubmit can be called multiple times', () => {
      const emit = vi.fn()
      const { handleSubmit } = useBaseBrainProperties(emit)
      handleSubmit()
      handleSubmit()
      expect(emit).toHaveBeenCalledTimes(2)
    })
  })

  describe('baseBrainProps', () => {
    it('defines modelValue as required Object', () => {
      expect(baseBrainProps.modelValue.type).toBe(Object)
      expect(baseBrainProps.modelValue.required).toBe(true)
    })

    it('defines inProgress as optional Boolean defaulting to false', () => {
      expect(baseBrainProps.inProgress.type).toBe(Boolean)
      expect(baseBrainProps.inProgress.default).toBe(false)
    })

    it('defines chatFlowData as Object with default empty object', () => {
      expect(baseBrainProps.chatFlowData.type).toBe(Object)
      expect(typeof baseBrainProps.chatFlowData.default).toBe('function')
      expect(baseBrainProps.chatFlowData.default()).toEqual({})
    })
  })
})
