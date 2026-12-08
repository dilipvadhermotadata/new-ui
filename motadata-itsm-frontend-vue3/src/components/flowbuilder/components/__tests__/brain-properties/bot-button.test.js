import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('../../brain-properties/forms/bot-properties-form.vue', () => ({
  default: {
    name: 'BotPropertiesForm',
    template: '<div class="stub-BotPropertiesForm"><slot /></div>',
    props: ['modelValue', 'inProgress', 'chatFlowData'],
    emits: ['submit', 'cancel'],
  },
}))
vi.mock('../../../mixins/base-brain-properties.js', () => ({
  useBaseBrainProperties: (emit) => ({ handleSubmit: () => emit('submit') }),
  baseBrainProps: {
    modelValue: { type: Object, required: true },
    inProgress: { type: Boolean, default: false },
    chatFlowData: { type: Object, default: () => ({}) },
  },
}))

import BotButton from '../../brain-properties/bot-button.vue'

const mountComponent = (props = {}) =>
  shallowMount(BotButton, {
    props: {
      modelValue: { displayName: 'Click me', payload: 'btn_payload' },
      ...props,
    },
  })

describe('BotButtonBrainProperties', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    expect(mountComponent().exists()).toBe(true)
  })

  it('emits submit when handleSubmit is called', () => {
    const wrapper = mountComponent()
    wrapper.vm.$.setupState.handleSubmit()
    expect(wrapper.emitted('submit')).toBeTruthy()
  })

  it('emits cancel when BotPropertiesForm emits cancel', async () => {
    const wrapper = mountComponent()
    await wrapper.findComponent({ name: 'BotPropertiesForm' }).trigger('cancel')
    expect(wrapper.emitted('cancel')).toBeTruthy()
  })
})
