import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

import { shallowMount } from '@vue/test-utils'
import SlaSettingsForm from '../sla-settings-form.vue'

function mount(props = {}) {
  return shallowMount(SlaSettingsForm, {
    props: {
      settings: { allowToEditDueBy: false },
      ...props,
    },
  })
}

describe('SlaSettingsForm', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without error', () => {
    expect(mount().exists()).toBe(true)
  })

  it('renders with allowToEditDueBy false', () => {
    const wrapper = mount({ settings: { allowToEditDueBy: false } })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders with allowToEditDueBy true', () => {
    const wrapper = mount({ settings: { allowToEditDueBy: true } })
    expect(wrapper.exists()).toBe(true)
  })

  it('contains allow_user_to_edit_due_by text', () => {
    const wrapper = mount()
    expect(wrapper.text()).toContain('allow_user_to_edit_due_by')
  })

  it('MSwitch receives checked attribute as string false when allowToEditDueBy is false', () => {
    const wrapper = mount({ settings: { allowToEditDueBy: false } })
    const mSwitch = wrapper.findComponent({ name: 'MSwitch' })
    // In shallowMount attributes are serialized as strings
    expect(mSwitch.attributes('checked')).toBe('false')
  })
})
