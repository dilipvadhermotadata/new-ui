import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import ManagerPicker from '../manager-picker.vue'

vi.mock('@/modules/users/users-api', () => ({
  getManagersApi: vi.fn(() =>
    Promise.resolve({
      items: [
        { id: 10, name: 'John', email: 'john@test.com' },
        { id: 20, name: 'Jane', email: 'jane@test.com' },
      ],
    })
  ),
  getGlobalUserApi: vi.fn(() => Promise.resolve({ id: 5, name: 'Bob', email: 'bob@test.com' })),
}))

import { getManagersApi, getGlobalUserApi } from '@/modules/users/users-api'

describe('ManagerPicker', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  const wrap = (props = {}) => mount(ManagerPicker, { props: { userId: 1, ...props } })

  it('renders without errors', () => {
    expect(wrap().exists()).toBe(true)
  })

  it('transformManager formats text with email', () => {
    const wrapper = wrap()
    const transform = wrapper.vm.$.setupState.transformManager
    const result = transform({
      items: [{ id: 1, name: 'Alice', email: 'alice@x.com', archived: false }],
    })
    expect(result[0]).toMatchObject({
      key: 1,
      text: 'Alice (alice@x.com)',
    })
  })

  it('transformManager formats text without email', () => {
    const wrapper = wrap()
    const transform = wrapper.vm.$.setupState.transformManager
    const result = transform({
      items: [{ id: 2, name: 'Bob', email: '', archived: false }],
    })
    expect(result[0].text).toBe('Bob')
  })

  it('searchFn fetches global user when modelValue set and not dirty', async () => {
    const wrapper = wrap({ modelValue: 5 })
    const fn = wrapper.vm.$.setupState.searchFn
    const result = await fn('', [])
    expect(getGlobalUserApi).toHaveBeenCalledWith(5, { archived: true })
    expect(result.items).toHaveLength(1)
  })

  it('searchFn calls getManagersApi when dirty', async () => {
    const wrapper = wrap({ modelValue: 5 })
    const state = wrapper.vm.$.setupState
    state.isDirty = true
    await state.searchFn('John', [{ text: 'Jane' }])
    expect(getManagersApi).toHaveBeenCalledWith(1, { name: 'John', selectedName: ['Jane'] }, 100, 0)
  })

  it('unassignedValue is 0', () => {
    const wrapper = wrap()
    expect(wrapper.vm.$.setupState.unassignedValue).toBe(0)
  })
})
