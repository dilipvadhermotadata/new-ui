import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMountWithPlugins } from '@tests/helpers/mount-helper'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))

vi.mock('@/modules/users/users-api', () => ({
  getUsersApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
}))

vi.mock('@/data/user', () => ({
  transformTechnicianPickerOptions: vi.fn((u) => ({ ...u, text: u.name })),
}))

vi.mock('@/components/code-editor.vue', () => ({
  default: { name: 'CodeEditor', template: '<div class="stub-CodeEditor" />', props: ['modelValue', 'disabled', 'options'] },
}))

import ShortcutForm from '../shortcut-form.vue'
import { getUsersApi } from '@/modules/users/users-api'

const dashboardContext = { availableModules: ['request', 'asset'] }

describe('ShortcutForm', () => {
  const defaultValue = { name: 'Test SC', moduleName: 'request', userIds: [], groupIds: [], customQuery: '' }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = shallowMountWithPlugins(ShortcutForm, {
      props: { value: defaultValue },
      global: { provide: { dashboardContext } },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('calls getUsersApi with onlyCxoUser filter on mount', async () => {
    shallowMountWithPlugins(ShortcutForm, {
      props: { value: defaultValue },
      global: { provide: { dashboardContext } },
    })
    await vi.waitFor(() => expect(getUsersApi).toHaveBeenCalled())
    expect(getUsersApi).toHaveBeenCalledWith('technician', { onlyCxoUser: true }, {}, undefined, undefined)
  })

  it('emits cxoUsers after fetching users', async () => {
    const { transformTechnicianPickerOptions } = await import('@/data/user')
    vi.mocked(getUsersApi).mockResolvedValueOnce({
      items: [{ id: 1, name: 'User1' }],
      total: 1,
    })
    vi.mocked(transformTechnicianPickerOptions).mockImplementation((u) => ({ id: u.id, text: u.name }))

    const wrapper = shallowMountWithPlugins(ShortcutForm, {
      props: { value: defaultValue },
      global: { provide: { dashboardContext } },
    })
    await vi.waitFor(() => expect(wrapper.emitted('cxoUsers')).toBeTruthy())
    expect(wrapper.emitted('cxoUsers')[0][0]).toEqual([{ id: 1, text: 'User1' }])
  })

  it('starts with empty cxoUsers list', () => {
    const wrapper = shallowMountWithPlugins(ShortcutForm, {
      props: { value: defaultValue },
      global: { provide: { dashboardContext } },
    })
    expect(wrapper.vm.cxoUsers).toEqual([])
  })

  it('accepts disabled prop', () => {
    const wrapper = shallowMountWithPlugins(ShortcutForm, {
      props: { value: defaultValue, disabled: true },
      global: { provide: { dashboardContext } },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts resetForm prop as function', () => {
    const resetForm = vi.fn()
    const wrapper = shallowMountWithPlugins(ShortcutForm, {
      props: { value: defaultValue, resetForm },
      global: { provide: { dashboardContext } },
    })
    expect(wrapper.exists()).toBe(true)
  })
})
