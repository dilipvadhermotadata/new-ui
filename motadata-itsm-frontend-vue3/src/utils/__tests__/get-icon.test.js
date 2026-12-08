import { describe, it, expect } from 'vitest'
import { getIconName, getIcon } from '@utils/get-icon'

describe('get-icon utilities', () => {
  describe('getIconName', () => {
    it('maps known icon ids to icon names', () => {
      expect(getIconName('work')).toBe('comments')
      expect(getIconName('task')).toBe('tasks')
      expect(getIconName('approval')).toBe('file-check')
      expect(getIconName('detail')).toBe('file-alt')
    })

    it('maps comment to "comments"', () => {
      expect(getIconName('comment')).toBe('comments')
    })

    it('returns "circle" for unknown icon ids', () => {
      expect(getIconName('unknown_icon')).toBe('circle')
      expect(getIconName('')).toBe('circle')
    })

    it('maps conversation to "comments-alt"', () => {
      expect(getIconName('conversation')).toBe('comments-alt')
    })

    it('maps change_activity to planningIcon', () => {
      expect(getIconName('change_activity')).toBe('planningIcon')
    })
  })

  describe('getIcon', () => {
    it('delegates to getIconName', () => {
      expect(getIcon('task')).toBe(getIconName('task'))
    })

    it('returns same result as getIconName for known ids', () => {
      expect(getIcon('work')).toBe('comments')
    })

    it('returns circle for unknown ids', () => {
      expect(getIcon('nonexistent')).toBe('circle')
    })

    it('returns correct icons for additional known ids', () => {
      expect(getIcon('activity')).toBe('clipboard')
      expect(getIcon('signature')).toBe('file-signature')
      expect(getIcon('request_information')).toBe('file-alt')
      expect(getIcon('relation')).toBe('relation')
      expect(getIcon('sla_history')).toBe('history')
      expect(getIcon('work_log')).toBe('file-exclamation-alt')
      expect(getIcon('email_notification')).toBe('bell')
      expect(getIcon('integration')).toBe('integration')
      expect(getIcon('request')).toBe('ticket-alt')
      expect(getIcon('problem')).toBe('problem')
    })
  })

  describe('getIconName — extended map coverage', () => {
    it('maps asset module icons correctly', () => {
      expect(getIconName('asset')).toBe('laptop')
      expect(getIconName('asset_hardware')).toBe('hardware-asset')
      expect(getIconName('asset_software')).toBe('software-asset')
      expect(getIconName('asset_non_it')).toBe('non-it-asset')
      expect(getIconName('asset_consumable')).toBe('consumable-asset')
    })

    it('maps status icons correctly', () => {
      expect(getIconName('success')).toBe('double-check-alt')
      expect(getIconName('pending')).toBe('square')
      expect(getIconName('progress')).toBe('implementation')
      expect(getIconName('completed')).toBe('double-check')
      expect(getIconName('rejected')).toBe('exclamation-triangle')
      expect(getIconName('in_review')).toBe('in-review')
    })

    it('maps vulnerability icons correctly', () => {
      expect(getIconName('vulnerabilities')).toBe('vulnerability')
      expect(getIconName('vuln')).toBe('vulnerability')
      expect(getIconName('vulnerability')).toBe('vulnerability')
      expect(getIconName('endpoints')).toBe('vulnerability-end-points')
    })

    it('maps baseline icons correctly', () => {
      expect(getIconName('baseline')).toBe('baseline')
      expect(getIconName('baselineAutoAssignmentTab')).toBe('auto-assignment')
      expect(getIconName('baselineAttributeTab')).toBe('attribute')
    })

    it('maps misc icons correctly', () => {
      expect(getIconName('knowledge')).toBe('knowledge')
      expect(getIconName('change')).toBe('change')
      expect(getIconName('release')).toBe('box-full')
      expect(getIconName('merged')).toBe('merge')
      expect(getIconName('member')).toBe('users')
      expect(getIconName('os_deployment')).toBe('desktop')
      expect(getIconName('geolocation')).toBe('geolocation')
      expect(getIconName('financial')).toBe('financial')
      expect(getIconName('feedback')).toBe('feedback')
    })
  })
})
