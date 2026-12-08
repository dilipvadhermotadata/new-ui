import { describe, it, expect, vi } from 'vitest'

vi.mock('@/utils/auth', () => ({
  getCurrentUser: () => ({ id: 1, name: 'Admin' }),
}))

vi.mock('@api', () => ({
  default: {
    get: vi.fn().mockResolvedValue({}),
    post: vi.fn().mockResolvedValue({}),
  },
}))

vi.mock('@utils/emitter', () => ({
  default: { on: vi.fn(), off: vi.fn(), emit: vi.fn() },
}))

vi.mock('@/state/form/helpers', () => ({
  useFormComputed: () => ({
    userForm: { value: { fields: [] } },
  }),
}))

vi.mock('@data/form', () => ({
  flattenFields: (fields) => fields || [],
}))

import { useFormHelper } from '../useFormHelper'

describe('useFormHelper', () => {
  it('returns all expected methods', () => {
    const helper = useFormHelper()
    expect(typeof helper.getValue).toBe('function')
    expect(typeof helper.setValue).toBe('function')
    expect(typeof helper.clearValue).toBe('function')
    expect(typeof helper.setOptions).toBe('function')
    expect(typeof helper.apiCall).toBe('function')
    expect(typeof helper.hideOptions).toBe('function')
    expect(typeof helper.showOptions).toBe('function')
    expect(typeof helper.enable).toBe('function')
    expect(typeof helper.disable).toBe('function')
    expect(typeof helper.setForm).toBe('function')
    expect(typeof helper.abort).toBe('function')
    expect(typeof helper.resetAbort).toBe('function')
    expect(typeof helper.canSubmit).toBe('function')
    expect(typeof helper.hide).toBe('function')
    expect(typeof helper.show).toBe('function')
  })

  it('canSubmit returns true initially', () => {
    const helper = useFormHelper()
    expect(helper.canSubmit()).toBe(true)
  })

  it('abort sets canSubmit to false', () => {
    const helper = useFormHelper()
    helper.abort('Error')
    expect(helper.canSubmit()).toBe(false)
    expect(helper.getAbortMessage()).toBe('Error')
  })

  it('resetAbort restores canSubmit', () => {
    const helper = useFormHelper()
    helper.abort()
    helper.resetAbort()
    expect(helper.canSubmit()).toBe(true)
    expect(helper.getAbortMessage()).toBeNull()
  })

  it('getValue returns null when form is not set', async () => {
    const helper = useFormHelper()
    const result = await helper.getValue('field')
    expect(result).toBeNull()
  })

  it('getLoggedInUser returns user object', () => {
    const helper = useFormHelper()
    const user = helper.getLoggedInUser()
    expect(user.id).toBe(1)
    expect(user.name).toBe('Admin')
  })
})
