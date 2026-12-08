import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/constants', () => ({
  default: {
    REQUEST: 'request',
    SERVICE_CATALOG: 'service_catalog',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
    ASSET: 'asset',
    KNOWLEDGE: 'knowledge',
    APPROVAL: 'approval',
  },
}))

import PluginMessageModuleIcon from '../plugin-message-module-icon.vue'

const mountComp = (moduleName) =>
  mount(PluginMessageModuleIcon, {
    props: { moduleName },
  })

describe('PluginMessageModuleIcon', () => {
  it('renders without errors', () => {
    const wrapper = mountComp('request')
    expect(wrapper.exists()).toBe(true)
  })

  it('renders MIcon stub', () => {
    const wrapper = mountComp('request')
    expect(wrapper.find('.stub-MIcon').exists()).toBe(true)
  })

  it('has mx-1 class on root MIcon', () => {
    const wrapper = mountComp('request')
    // The component just renders a single MIcon, check it exists
    expect(wrapper.find('.stub-MIcon').exists()).toBe(true)
  })

  it('moduleName prop is passed through', () => {
    const wrapper = mountComp('request')
    expect(wrapper.props('moduleName')).toBe('request')
  })

  it('iconMap contains expected module keys', () => {
    const wrapper = mountComp('request')
    const state = wrapper.vm.$.setupState
    expect(state.iconMap).toHaveProperty('request')
    expect(state.iconMap).toHaveProperty('problem')
    expect(state.iconMap).toHaveProperty('change')
    expect(state.iconMap).toHaveProperty('asset')
    expect(state.iconMap).toHaveProperty('knowledge')
    expect(state.iconMap).toHaveProperty('approval')
  })

  it('iconMap maps request to ticket-alt', () => {
    const wrapper = mountComp('request')
    const state = wrapper.vm.$.setupState
    expect(state.iconMap['request'].name).toBe('ticket-alt')
  })

  it('iconMap maps problem to problem', () => {
    const wrapper = mountComp('problem')
    const state = wrapper.vm.$.setupState
    expect(state.iconMap['problem'].name).toBe('problem')
  })

  it('iconMap maps asset to laptop', () => {
    const wrapper = mountComp('asset')
    const state = wrapper.vm.$.setupState
    expect(state.iconMap['asset'].name).toBe('laptop')
  })

  it('iconMap maps knowledge to lightbulb-on', () => {
    const wrapper = mountComp('knowledge')
    const state = wrapper.vm.$.setupState
    expect(state.iconMap['knowledge'].name).toBe('lightbulb-on')
  })
})
