import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (key, params) => (params ? `${key}:${JSON.stringify(params)}` : key),
    tc: (key) => key,
  }),
}))

import ConfirmSubmitModal from '../confirm-submit-modal.vue'

// FlotoConfirmModal in production renders OK/Cancel buttons. For tests we
// expose the message slot and the cancel/confirm emit channels.
const FlotoConfirmModalStub = {
  name: 'FlotoConfirmModal',
  props: ['modelValue'],
  emits: ['cancel', 'confirm', 'update:modelValue'],
  template:
    '<div class="stub-FlotoConfirmModal" v-if="modelValue"><slot name="icon" /><slot name="message" /><button data-test="cancel" @click="$emit(\'cancel\')">cancel</button><button data-test="confirm" @click="$emit(\'confirm\')">confirm</button></div>',
}

const mountModal = (props = {}, slots = {}) =>
  mount(ConfirmSubmitModal, {
    props: { moduleName: 'user_survey', ...props },
    slots,
    global: { stubs: { FlotoConfirmModal: FlotoConfirmModalStub } },
  })

describe('ConfirmSubmitModal', () => {
  beforeEach(() => vi.clearAllMocks())

  describe('rendering', () => {
    it('renders without errors', () => {
      const wrapper = mountModal()
      expect(wrapper.exists()).toBe(true)
    })

    it('opens automatically (internalVisible defaults to true)', () => {
      const wrapper = mountModal()
      expect(wrapper.findComponent({ name: 'FlotoConfirmModal' }).props('modelValue')).toBe(true)
    })

    it('renders default message using t() + tc(moduleName)', () => {
      const wrapper = mountModal({ moduleName: 'user_survey' })
      expect(wrapper.text()).toContain('confirm_submit')
      expect(wrapper.text()).toContain('user_survey')
    })

    it('renders custom message via the message slot', () => {
      const wrapper = mountModal({}, { message: '<span class="custom-msg">Are you sure?</span>' })
      expect(wrapper.find('.custom-msg').exists()).toBe(true)
      expect(wrapper.text()).toContain('Are you sure?')
    })

    it('renders the icon slot with check-circle MIcon', () => {
      const wrapper = mountModal()
      const icon = wrapper.findComponent({ name: 'MIcon' })
      expect(icon.exists()).toBe(true)
      expect(icon.attributes('name')).toBe('check-circle')
    })
  })

  describe('emits', () => {
    it('emits hide and closes itself on cancel', async () => {
      const wrapper = mountModal()
      await wrapper.find('[data-test="cancel"]').trigger('click')
      expect(wrapper.emitted('hide')).toHaveLength(1)
      expect(wrapper.findComponent({ name: 'FlotoConfirmModal' }).props('modelValue')).toBe(false)
    })

    it('emits confirm and closes itself on confirm', async () => {
      const wrapper = mountModal()
      await wrapper.find('[data-test="confirm"]').trigger('click')
      expect(wrapper.emitted('confirm')).toHaveLength(1)
      expect(wrapper.findComponent({ name: 'FlotoConfirmModal' }).props('modelValue')).toBe(false)
    })

    it('does not emit confirm when only cancel is clicked', async () => {
      const wrapper = mountModal()
      await wrapper.find('[data-test="cancel"]').trigger('click')
      expect(wrapper.emitted('confirm')).toBeUndefined()
    })
  })

  describe('props', () => {
    it('declares moduleName as required String', () => {
      const def = ConfirmSubmitModal.props.moduleName
      expect(def.required).toBe(true)
      expect(def.type).toBe(String)
    })
  })

  describe('component metadata', () => {
    it('uses defineOptions name = ConfirmSubmitModal', () => {
      expect(ConfirmSubmitModal.name).toBe('ConfirmSubmitModal')
    })
  })
})
