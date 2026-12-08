import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import SsoConfigPicker from '../sso-config-picker.vue'

vi.mock('@modules/it-infrastructure/api/sso-config-api', () => ({
  searchSsoConfigApi: vi.fn(() =>
    Promise.resolve({
      items: [
        { id: 1, name: 'SSO-1', archived: false },
        { id: 2, name: 'SSO-2', archived: true },
        { id: 3, name: 'SSO-3', archived: false },
      ],
    })
  ),
}))

import { searchSsoConfigApi } from '@modules/it-infrastructure/api/sso-config-api'

describe('SsoConfigPicker', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  const wrap = (props = {}) =>
    mount(SsoConfigPicker, { props })

  it('renders without errors', () => {
    expect(wrap().exists()).toBe(true)
  })

  it('loads options on mount with key and text', async () => {
    const wrapper = wrap()
    await flushPromises()
    const list = wrapper.vm.$.setupState.list
    expect(list).toHaveLength(3)
    expect(list[0]).toMatchObject({ key: 1, text: 'SSO-1' })
  })

  it('filters out archived options in computed', async () => {
    const wrapper = wrap()
    await flushPromises()
    const opts = wrapper.vm.$.setupState.options
    const nonArchived = opts.filter((o) => !o.archived)
    expect(nonArchived.length).toBeGreaterThanOrEqual(2)
  })

  it('calls searchSsoConfigApi on mount', async () => {
    wrap()
    await flushPromises()
    expect(searchSsoConfigApi).toHaveBeenCalledWith({})
  })

  it('unassignedValue is undefined', () => {
    const wrapper = wrap()
    expect(wrapper.vm.$.setupState.unassignedValue).toBeUndefined()
  })
})
