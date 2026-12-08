import { describe, it, expect } from 'vitest'
import { transformFeedbackSetting } from '@data/feedback'

describe('feedback.js', () => {
  describe('transformFeedbackSetting', () => {
    it('maps all feedback setting fields', () => {
      const result = transformFeedbackSetting({
        id: 1,
        sendOnResolved: true,
        sendOnClosed: false,
        sendManually: true,
        allowOnlyOneFeedback: false,
      })
      expect(result).toEqual({
        id: 1,
        sendOnResolved: true,
        sendOnClosed: false,
        sendManually: true,
        allowOnlyOneFeedback: false,
      })
    })

    it('handles undefined fields', () => {
      const result = transformFeedbackSetting({})
      expect(result.sendOnResolved).toBeUndefined()
      expect(result.sendOnClosed).toBeUndefined()
    })
  })
})
