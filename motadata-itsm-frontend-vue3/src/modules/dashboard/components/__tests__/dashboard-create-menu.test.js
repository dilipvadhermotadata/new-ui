import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, __t: (k) => k }),
}))

import DashboardCreateMenu from '../dashboard-create-menu.vue'

const stubs = {
  MFloatButtonGroup: {
    name: 'MFloatButtonGroup',
    props: ['open'],
    emits: ['update:open'],
    template: '<div><slot /></div>',
  },
  MFloatButton: {
    name: 'MFloatButton',
    props: ['description'],
    emits: ['click'],
    template: '<button @click="$emit(\'click\')" />',
  },
}

const mountMenu = () => shallowMount(DashboardCreateMenu, { global: { stubs } })

describe('DashboardCreateMenu', () => {
  it('emits open-change when the group toggles open', async () => {
    const wrapper = mountMenu()
    await wrapper.findComponent({ name: 'MFloatButtonGroup' }).vm.$emit('update:open', true)
    expect(wrapper.emitted('open-change')).toEqual([[true]])
    expect(wrapper.findComponent({ name: 'MFloatButtonGroup' }).props('open')).toBe(true)
  })

  it('ignores a repeated state report', async () => {
    const wrapper = mountMenu()
    await wrapper.findComponent({ name: 'MFloatButtonGroup' }).vm.$emit('update:open', false)
    expect(wrapper.emitted('open-change')).toBeUndefined()
  })

  it.each([
    [0, 'create-dashboard'],
    [1, 'create-widget'],
  ])('picking button %i emits %s and closes the menu', async (idx, event) => {
    const wrapper = mountMenu()
    const group = wrapper.findComponent({ name: 'MFloatButtonGroup' })
    await group.vm.$emit('update:open', true)
    await wrapper.findAllComponents({ name: 'MFloatButton' })[idx].vm.$emit('click')
    expect(wrapper.emitted(event)).toHaveLength(1)
    expect(wrapper.emitted('open-change')).toEqual([[true], [false]])
    expect(group.props('open')).toBe(false)
  })
})
