import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('../chatflow-example-set-input.vue', () => ({
  default: { name: 'ChatFlowExamplesSetInput', template: '<div />' },
}))

import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import ChatFlowForm from '../chat-flow-form.vue'

const makeFormData = (overrides = {}) => ({
  name: '',
  description: '',
  examples: [],
  applicableChatTypes: [],
  ...overrides,
})

describe('ChatFlowForm', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(ChatFlowForm, {
      props: { formData: makeFormData(), resetForm: vi.fn() },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('has component name ChatFlowForm', () => {
    const wrapper = shallowMount(ChatFlowForm, {
      props: { formData: makeFormData(), resetForm: vi.fn() },
    })
    expect(wrapper.vm.$options.name).toBe('ChatFlowForm')
  })

  it('applicableChatTypeOptions computed includes all + 9 platforms', () => {
    const wrapper = shallowMount(ChatFlowForm, {
      props: { formData: makeFormData(), resetForm: vi.fn() },
    })
    const opts = wrapper.vm.$.setupState.applicableChatTypeOptions
    // 1 'all' option + 9 platform options (web, teams, slack, telegram, facebook_messenger, whatsapp, viber, line, google_chat)
    expect(opts.length).toBe(10)
    expect(opts.map((o) => o.value)).toContain('all')
    expect(opts.map((o) => o.value)).toContain('web')
    expect(opts.map((o) => o.value)).toContain('slack')
    expect(opts.map((o) => o.value)).toContain('teams')
    expect(opts.map((o) => o.value)).toContain('telegram')
  })

  it('allChatTypes computed includes all option values', () => {
    const wrapper = shallowMount(ChatFlowForm, {
      props: { formData: makeFormData(), resetForm: vi.fn() },
    })
    const allTypes = wrapper.vm.$.setupState.allChatTypes
    expect(Array.isArray(allTypes)).toBe(true)
    expect(allTypes.length).toBe(10)
    expect(allTypes).toContain('all')
  })

  it('handleChange with field=all and isChecked=true calls resetForm with all types', () => {
    const resetForm = vi.fn()
    const wrapper = shallowMount(ChatFlowForm, {
      props: { formData: makeFormData(), resetForm },
    })
    wrapper.vm.$.setupState.handleChange(true, 'all')
    const allTypes = wrapper.vm.$.setupState.allChatTypes
    expect(resetForm).toHaveBeenCalledWith(
      expect.objectContaining({ applicableChatTypes: allTypes })
    )
  })

  it('handleChange with field=all and isChecked=false calls resetForm with empty array', () => {
    const resetForm = vi.fn()
    const wrapper = shallowMount(ChatFlowForm, {
      props: { formData: makeFormData(), resetForm },
    })
    wrapper.vm.$.setupState.handleChange(false, 'all')
    expect(resetForm).toHaveBeenCalledWith(
      expect.objectContaining({ applicableChatTypes: [] })
    )
  })

  it('handleChange adding a non-all type updates applicableChatTypes', () => {
    const resetForm = vi.fn()
    const wrapper = shallowMount(ChatFlowForm, {
      props: { formData: makeFormData({ applicableChatTypes: ['slack'] }), resetForm },
    })
    wrapper.vm.$.setupState.handleChange(true, 'teams')
    expect(resetForm).toHaveBeenCalledWith(
      expect.objectContaining({
        applicableChatTypes: expect.arrayContaining(['slack', 'teams']),
      })
    )
  })

  it('handleChange removing a type filters it out', () => {
    const resetForm = vi.fn()
    const wrapper = shallowMount(ChatFlowForm, {
      props: { formData: makeFormData({ applicableChatTypes: ['slack', 'teams', 'all'] }), resetForm },
    })
    wrapper.vm.$.setupState.handleChange(false, 'slack')
    const called = resetForm.mock.calls[0][0].applicableChatTypes
    expect(called).not.toContain('slack')
    expect(called).not.toContain('all')
  })

  it('setApplicableChatType calls resetForm with updated types', () => {
    const resetForm = vi.fn()
    const wrapper = shallowMount(ChatFlowForm, {
      props: { formData: makeFormData(), resetForm },
    })
    wrapper.vm.$.setupState.setApplicableChatType(['web', 'slack'])
    expect(resetForm).toHaveBeenCalledWith(
      expect.objectContaining({ applicableChatTypes: ['web', 'slack'] })
    )
  })
})
