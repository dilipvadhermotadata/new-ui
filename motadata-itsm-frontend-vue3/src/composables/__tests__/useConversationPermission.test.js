import { describe, it, expect, vi, beforeEach } from 'vitest'

const state = vi.hoisted(() => ({ allowed: [], portal: false, user: {} }))

vi.mock('@/state/preference', () => ({
  usePreferenceComputed: () => ({
    myAllowedModules: {
      get value() {
        return state.allowed
      },
    },
  }),
}))

vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({
    isPortalLogin: {
      get value() {
        return state.portal
      },
    },
    user: {
      get value() {
        return state.user
      },
    },
  }),
}))

import { useConversationPermissions } from '../useConversationPermission'

describe('useConversationPermissions', () => {
  beforeEach(() => {
    state.allowed = []
    state.portal = false
    state.user = { isSuperAdmin: false, superAdminRole: false }
  })

  it('denies note create in request when the role lacks Create Notes', () => {
    const { canCreateConversation } = useConversationPermissions()
    expect(canCreateConversation('request', 'note')).toBe(false)
  })

  it('checks notes permissions for the note type', () => {
    state.allowed = ['request.notes.create', 'request.notes.update']
    const p = useConversationPermissions()
    expect(p.canCreateConversation('request', 'note')).toBe(true)
    expect(p.canUpdateConversation('request', 'note')).toBe(true)
    expect(p.canDeleteConversation('request', 'note')).toBe(false)
  })

  it.each(['technician_to_requester', 'forward_notification', 'collaborate'])(
    'checks conversations permissions for %s, not notes permissions',
    (type) => {
      state.allowed = ['change.notes.create', 'change.notes.delete']
      const p = useConversationPermissions()
      expect(p.canCreateConversation('change', type)).toBe(false)
      expect(p.canDeleteConversation('change', type)).toBe(false)

      state.allowed = ['change.conversations.create', 'change.conversations.delete']
      expect(p.canCreateConversation('change', type)).toBe(true)
      expect(p.canDeleteConversation('change', type)).toBe(true)
    }
  )

  it.each(['technician_to_requester', 'forward_notification', 'collaborate'])(
    'does not gate updating %s, which has no Update permission',
    (type) => {
      const p = useConversationPermissions()
      expect(p.canUpdateConversation('request', type)).toBe(true)
    }
  )

  it('still gates updating a note on Update Notes', () => {
    state.allowed = ['request.notes.create']
    const p = useConversationPermissions()
    expect(p.canUpdateConversation('request', 'note')).toBe(false)
  })

  it('scopes permissions per module', () => {
    state.allowed = ['problem.notes.create']
    const p = useConversationPermissions()
    expect(p.canCreateConversation('problem', 'note')).toBe(true)
    expect(p.canCreateConversation('release', 'note')).toBe(false)
  })

  it.each(['request', 'problem', 'change', 'release', 'project'])(
    'gates the %s module',
    (moduleName) => {
      const p = useConversationPermissions()
      expect(p.canCreateConversation(moduleName, 'collaborate')).toBe(false)
    }
  )

  it.each(['task', 'purchase', 'user_survey', 'knowledge', 'approval_stage'])(
    'does not gate the %s module',
    (moduleName) => {
      const p = useConversationPermissions()
      expect(p.canCreateConversation(moduleName, 'note')).toBe(true)
      expect(p.canDeleteConversation(moduleName, 'collaborate')).toBe(true)
    }
  )

  it.each(['solution', 'diagnosis', 'conclusion', 'feedback'])(
    'does not gate the %s type',
    (type) => {
      const p = useConversationPermissions()
      expect(p.canCreateConversation('request', type)).toBe(true)
    }
  )

  it('leaves portal users to server-side enforcement outside project', () => {
    state.portal = true
    const p = useConversationPermissions()
    expect(p.canCreateConversation('request', 'note')).toBe(true)
    expect(p.canDeleteConversation('request', 'technician_to_requester')).toBe(true)
  })

  it('gates portal users in project, where requester roles carry the permissions', () => {
    state.portal = true
    const p = useConversationPermissions()
    expect(p.canCreateConversation('project', 'note')).toBe(false)

    state.allowed = ['project.notes.create']
    expect(p.canCreateConversation('project', 'note')).toBe(true)
  })

  it.each([{ isSuperAdmin: true }, { superAdminRole: true }])(
    'does not gate super admins (%o), who pass every server permission check',
    (flags) => {
      state.user = flags
      const p = useConversationPermissions()
      expect(p.canCreateConversation('request', 'note')).toBe(true)
      expect(p.canDeleteConversation('change', 'technician_to_requester')).toBe(true)
    }
  )

  it('ignores the manage_* grouping keys on their own', () => {
    state.allowed = ['request.notes.manage', 'request.conversations.manage']
    const p = useConversationPermissions()
    expect(p.canCreateConversation('request', 'note')).toBe(false)
    expect(p.canCreateConversation('request', 'collaborate')).toBe(false)
  })
})
