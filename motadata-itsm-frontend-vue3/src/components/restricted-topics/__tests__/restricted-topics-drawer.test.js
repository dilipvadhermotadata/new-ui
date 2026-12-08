import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k }),
}))

vi.mock('../add-topic-drawer.vue', () => ({
  default: { name: 'AddTopicDrawer', template: '<div class="stub-AddTopicDrawer" />' },
}))

vi.mock('@/utils/id', () => ({
  generateId: vi.fn(() => 'gen-id'),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import RestrictedTopicsDrawer from '../restricted-topics-drawer.vue'

const crudContainerStub = {
  name: 'FlotoCrudContainer',
  template: '<div><slot name="add-controls" /></div>',
  methods: { refresh: vi.fn() },
}

const mountOptions = (props) => ({
  props,
  global: { stubs: { FlotoCrudContainer: crudContainerStub } },
})

describe('restricted-topics/restricted-topics-drawer.vue', () => {
  const topics = [
    { name: 'Politics', description: 'Political discussions' },
    { name: 'Religion', description: 'Religious discussions' },
  ]

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('mounts without errors', () => {
    const wrapper = shallowMountWithPlugins(
      RestrictedTopicsDrawer,
      mountOptions({ open: true, modelValue: topics })
    )
    expect(wrapper.exists()).toBe(true)
  })

  it('does not wire a dead @update handler on the search MInput', () => {
    const wrapper = shallowMountWithPlugins(
      RestrictedTopicsDrawer,
      mountOptions({ open: true, modelValue: topics })
    )
    const input = wrapper.findComponent({ name: 'MInput' })
    expect(input.exists()).toBe(true)
    expect(Object.keys(input.vm.$attrs)).not.toContain('onUpdate')
  })

  it('regression: getTopics filters by the search term via the filteredTopics watcher path', async () => {
    const wrapper = shallowMountWithPlugins(
      RestrictedTopicsDrawer,
      mountOptions({ open: true, modelValue: topics })
    )
    const setup = wrapper.vm.$.setupState
    setup.search = 'religion'
    await wrapper.vm.$nextTick()

    const result = await setup.getTopics(10, 0)

    expect(result.items).toHaveLength(1)
    expect(result.items[0].name).toBe('Religion')
    expect(result.total).toBe(1)
  })

  it('empty search term returns the full topic list', async () => {
    const wrapper = shallowMountWithPlugins(
      RestrictedTopicsDrawer,
      mountOptions({ open: true, modelValue: topics })
    )
    const result = await wrapper.vm.$.setupState.getTopics(10, 0)

    expect(result.items).toHaveLength(2)
    expect(result.total).toBe(2)
  })

  it('non-matching search term returns an empty list, not the full list', async () => {
    const wrapper = shallowMountWithPlugins(
      RestrictedTopicsDrawer,
      mountOptions({ open: true, modelValue: topics })
    )
    const setup = wrapper.vm.$.setupState
    setup.search = 'no-such-topic'
    await wrapper.vm.$nextTick()

    const result = await setup.getTopics(10, 0)

    expect(result.items).toHaveLength(0)
    expect(result.total).toBe(0)
  })
})
