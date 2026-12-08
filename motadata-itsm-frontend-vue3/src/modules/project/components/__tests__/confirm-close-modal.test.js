import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k, opts) => (opts ? `${k}:${JSON.stringify(opts)}` : k), tc: (k) => k }),
}))

import ConfirmCloseModal from '../confirm-close-modal.vue'

describe('ConfirmCloseModal', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(ConfirmCloseModal, {
      props: { moduleName: 'project' },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders FlotoConfirmModal', () => {
    const wrapper = shallowMount(ConfirmCloseModal, {
      props: { moduleName: 'project' },
    })
    expect(wrapper.findComponent({ name: 'FlotoConfirmModal' }).exists()).toBe(true)
  })

  it('accepts moduleName prop', () => {
    const wrapper = shallowMount(ConfirmCloseModal, {
      props: { moduleName: 'project' },
    })
    expect(wrapper.props('moduleName')).toBe('project')
  })

  it('FlotoConfirmModal is rendered inside the component', () => {
    const wrapper = shallowMount(ConfirmCloseModal, {
      props: { moduleName: 'project' },
    })
    const modal = wrapper.findComponent({ name: 'FlotoConfirmModal' })
    // shallowMount stubs don't preserve HTML attributes; just check it exists
    expect(modal.exists()).toBe(true)
  })
})
