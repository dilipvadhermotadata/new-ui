import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

const mockGetWatcherApi = vi.fn().mockResolvedValue({ users: [] })
const mockUpdateWatcherApi = vi.fn().mockResolvedValue({})
vi.mock('../../../components/action-menu-items/../../ticket-api', () => ({
  getWatcherApi: (...args) => mockGetWatcherApi(...args),
  updateWatcherApi: (...args) => mockUpdateWatcherApi(...args),
}))

import AddWatcherAction from '../../../components/action-menu-items/add-watcher.vue'

describe('add-watcher.vue', () => {
  const mount = (props = {}) =>
    shallowMount(AddWatcherAction, {
      props: { resourceId: 1, moduleName: 'request', show: true, ...props },
      global: { stubs: { WatcherForm: { template: '<div />' } } },
    })

  beforeEach(() => vi.clearAllMocks())

  it('renders', () => {
    expect(mount().exists()).toBe(true)
  })

  it('accepts required props', () => {
    const wrapper = mount()
    expect(wrapper.props('resourceId')).toBe(1)
    expect(wrapper.props('moduleName')).toBe('request')
  })

  it('fetches watcher data on drawer show', async () => {
    const wrapper = mount()
    await wrapper.vm.onDrawerShow()
    expect(mockGetWatcherApi).toHaveBeenCalledWith('request', 1)
  })

  it('submits updated watcher data', async () => {
    const wrapper = mount()
    wrapper.vm.formData = { users: [1, 2] }
    await wrapper.vm.handleFormSubmit()
    expect(mockUpdateWatcherApi).toHaveBeenCalledWith(
      'request',
      expect.objectContaining({ id: 1, users: [1, 2] })
    )
    expect(wrapper.emitted('update:show')).toBeTruthy()
    expect(wrapper.emitted('saved')).toBeTruthy()
  })
})
