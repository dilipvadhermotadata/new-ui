import { describe, it, expect, vi } from 'vitest'

vi.mock('@/constants', () => ({
  default: {
    REQUEST: 'request',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
    PURCHASE: 'purchase',
    USER_SURVEY: 'user_survey',
    PROJECT: 'project',
    TASK: 'task',
    APPROVAL_STAGE: 'approval_stage',
    KNOWLEDGE: 'knowledge',
  },
}))

vi.mock('@/utils/get-module-translator', () => ({
  getRootTranslator: () => (key) => key,
  getRootPluaralTranslator: () => (key) => key,
}))

import { ConversationType } from '../conversation-types'

describe('conversation-types', () => {
  it('returns an object with all conversation types', () => {
    const types = ConversationType()
    expect(types).toBeDefined()
    expect(typeof types).toBe('object')
  })

  it('has technician_to_requester type', () => {
    const types = ConversationType()
    const t = types.technician_to_requester
    expect(t.type).toBe('technician_to_requester')
    expect(t.enableMention).toBe(true)
    expect(t.editorToolbar).toBe(true)
    expect(t.icon).toBe('lucide-reply')
    expect(t.command).toBe('reply')
    expect(t.order).toBe(1)
    expect(t.modules).toContain('request')
  })

  it('has requestor_to_technician type', () => {
    const types = ConversationType()
    expect(types.requestor_to_technician.type).toBe('requestor_to_technician')
    expect(types.requestor_to_technician.command).toBe('reply')
  })

  it('has forward_notification type', () => {
    const types = ConversationType()
    expect(types.forward_notification.type).toBe('forward_notification')
    expect(types.forward_notification.command).toBe('forward')
    expect(types.forward_notification.icon).toBe('lucide-forward')
  })

  it('has solution type with correct modules', () => {
    const types = ConversationType()
    expect(types.solution.type).toBe('solution')
    expect(types.solution.modules).toContain('request')
    expect(types.solution.modules).toContain('problem')
    expect(types.solution.command).toBe('solution')
  })

  it('has conclusion type', () => {
    const types = ConversationType()
    expect(types.conclusion.type).toBe('conclusion')
    expect(types.conclusion.enableMention).toBe(false)
  })

  it('has diagnosis type', () => {
    const types = ConversationType()
    expect(types.diagnosis.type).toBe('diagnosis')
    expect(types.diagnosis.command).toBe('diagnosis')
  })

  it('has collaborate type with many modules', () => {
    const types = ConversationType()
    expect(types.collaborate.modules.length).toBeGreaterThanOrEqual(5)
    expect(types.collaborate.command).toBe('collaborate')
  })

  it('has note type with many modules', () => {
    const types = ConversationType()
    expect(types.note.modules.length).toBeGreaterThanOrEqual(5)
    expect(types.note.command).toBe('note')
  })

  it('has feedback type that cannot be created', () => {
    const types = ConversationType()
    expect(types.feedback.canCreate).toBe(false)
  })

  it('has comment_on_task type', () => {
    const types = ConversationType()
    expect(types.comment_on_task.type).toBe('comment_on_task')
    expect(types.comment_on_task.modules).toContain('task')
  })

  it('has comment_on_approval type', () => {
    const types = ConversationType()
    expect(types.comment_on_approval.type).toBe('comment_on_approval')
    expect(types.comment_on_approval.modules).toContain('approval_stage')
  })

  it('has other_user_to_requster type that cannot be created', () => {
    const types = ConversationType()
    expect(types.other_user_to_requster.canCreate).toBe(false)
  })

  it('has email_content type that cannot be created', () => {
    const types = ConversationType()
    expect(types.email_content.canCreate).toBe(false)
  })

  it('has review type', () => {
    const types = ConversationType()
    expect(types.review.type).toBe('review')
    expect(types.review.modules).toContain('knowledge')
  })

  it('all types have required borderClass and activeBgClass', () => {
    const types = ConversationType()
    Object.values(types).forEach((t) => {
      expect(t.borderClass).toBeDefined()
      expect(t.activeBgClass).toBeDefined()
      expect(t.textClass).toBeDefined()
    })
  })
})
