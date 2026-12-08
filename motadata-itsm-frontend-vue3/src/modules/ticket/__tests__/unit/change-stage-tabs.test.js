import { describe, it, expect } from 'vitest'
import {
  getDisabledTabsForStage,
  takeConfirmationOnStageChange,
} from '../../components/helpers/change-stage-tabs.js'

describe('change-stage-tabs', () => {
  describe('getDisabledTabsForStage', () => {
    it('returns ["approval"] for "submitted" stage', () => {
      expect(getDisabledTabsForStage('submitted')).toEqual(['approval'])
    })

    it('returns ["approval"] for "planning" stage', () => {
      expect(getDisabledTabsForStage('planning')).toEqual(['approval'])
    })

    it('returns correct tabs for "approval" stage', () => {
      expect(getDisabledTabsForStage('approval')).toEqual([
        'change_activity',
        'task',
        'relation',
        'field_update',
      ])
    })

    it('returns correct tabs for "implementation" stage', () => {
      expect(getDisabledTabsForStage('implementation')).toEqual(['change_activity', 'approval'])
    })

    it('returns correct tabs for "build" stage', () => {
      expect(getDisabledTabsForStage('build')).toEqual(['change_activity', 'approval'])
    })

    it('returns correct tabs for "testing" stage', () => {
      expect(getDisabledTabsForStage('testing')).toEqual(['change_activity', 'approval'])
    })

    it('returns correct tabs for "deployment" stage', () => {
      expect(getDisabledTabsForStage('deployment')).toEqual(['change_activity', 'approval'])
    })

    it('returns correct tabs for "review" stage', () => {
      expect(getDisabledTabsForStage('review')).toEqual([
        'change_activity',
        'task',
        'approval',
        'relation',
        'field_update',
      ])
    })

    it('disables the planning tab for "close" stage', () => {
      expect(getDisabledTabsForStage('close')).toEqual(['change_activity'])
    })

    it('returns empty array for unknown stage', () => {
      expect(getDisabledTabsForStage('unknown')).toEqual([])
    })

    it('returns empty array for undefined stage', () => {
      expect(getDisabledTabsForStage(undefined)).toEqual([])
    })
  })

  describe('takeConfirmationOnStageChange', () => {
    it('is an array with "completed" and "accepted"', () => {
      expect(takeConfirmationOnStageChange).toEqual(['completed', 'accepted'])
    })

    it('has exactly 2 entries', () => {
      expect(takeConfirmationOnStageChange).toHaveLength(2)
    })
  })
})
