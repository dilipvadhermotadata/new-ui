import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/utils/color', () => ({
  getTagStyleFromColor: vi.fn(() => ({ color: 'white', background: 'green' })),
  colors: {
    orange: '#f5a623',
    error: '#f04e3e',
    success: '#89c540',
    'neutral-light': '#999',
  },
}))
vi.mock('@/state/preference', () => ({
  usePreferenceComputed: () => ({ theme: { value: 'default' } }),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k }),
}))

import ApprovalStatusIcon from '../approval-status-icon.vue'

describe('ApprovalStatusIcon', () => {
  it('renders without errors', () => {
    const wrapper = mount(ApprovalStatusIcon, {
      props: { status: 'pending' },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('defaults dot to false', () => {
    const wrapper = mount(ApprovalStatusIcon, {
      props: { status: 'pending' },
    })
    expect(wrapper.props('dot')).toBe(false)
  })

  it('defaults size to 2x', () => {
    const wrapper = mount(ApprovalStatusIcon, {
      props: { status: 'pending' },
    })
    expect(wrapper.props('size')).toBe('2x')
  })

  it('computes orange color for pending status', () => {
    const wrapper = mount(ApprovalStatusIcon, {
      props: { status: 'pending' },
    })
    const state = wrapper.vm.$.setupState
    expect(state.color).toBe('#f5a623')
  })

  it('computes orange color for referred_back status', () => {
    const wrapper = mount(ApprovalStatusIcon, {
      props: { status: 'referred_back' },
    })
    const state = wrapper.vm.$.setupState
    expect(state.color).toBe('#f5a623')
  })

  it('computes error color for rejected status', () => {
    const wrapper = mount(ApprovalStatusIcon, {
      props: { status: 'rejected' },
    })
    const state = wrapper.vm.$.setupState
    expect(state.color).toBe('#f04e3e')
  })

  it('computes success color for approved status', () => {
    const wrapper = mount(ApprovalStatusIcon, {
      props: { status: 'approved' },
    })
    const state = wrapper.vm.$.setupState
    expect(state.color).toBe('#89c540')
  })

  it('computes success color for pre_approved status', () => {
    const wrapper = mount(ApprovalStatusIcon, {
      props: { status: 'pre_approved' },
    })
    const state = wrapper.vm.$.setupState
    expect(state.color).toBe('#89c540')
  })

  it('computes neutral color for ignored status', () => {
    const wrapper = mount(ApprovalStatusIcon, {
      props: { status: 'ignored' },
    })
    const state = wrapper.vm.$.setupState
    expect(state.color).toBe('#999')
  })

  it('computes neutral color for unknown status', () => {
    const wrapper = mount(ApprovalStatusIcon, {
      props: { status: 'unknown' },
    })
    const state = wrapper.vm.$.setupState
    expect(state.color).toBe('#999')
  })
})
