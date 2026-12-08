import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k, params) => (params ? `${k}:${JSON.stringify(params)}` : k),
    tc: (k) => k,
  }),
}))

import ConfirmCloseModal from '../confirm-close-modal.vue'

const FlotoConfirmModalStub = {
  name: 'FlotoConfirmModal',
  props: ['open'],
  emits: ['cancel', 'confirm'],
  template:
    '<div class="stub-FlotoConfirmModal"><slot name="icon" /><slot name="message" /><button data-test="confirm" @click="$emit(\'confirm\')">c</button><button data-test="cancel" @click="$emit(\'cancel\')">x</button></div>',
}

const mountModal = (props = {}, slots = {}) =>
  mount(ConfirmCloseModal, {
    props: { moduleName: 'user_survey', ...props },
    slots,
    global: { stubs: { FlotoConfirmModal: FlotoConfirmModalStub } },
  })

describe('ConfirmCloseModal', () => {
  beforeEach(() => vi.clearAllMocks())

  it('always renders the FlotoConfirmModal (source uses unconditional `open`)', () => {
    const wrapper = mountModal()
    expect(wrapper.findComponent({ name: 'FlotoConfirmModal' }).exists()).toBe(true)
  })

  it('renders default confirm-close message with module name', () => {
    const wrapper = mountModal()
    expect(wrapper.text()).toContain('confirm_close')
    expect(wrapper.text()).toContain('user_survey')
  })

  it('renders custom message slot when provided', () => {
    const wrapper = mountModal({}, { message: '<span class="custom">Are you sure?</span>' })
    expect(wrapper.find('.custom').exists()).toBe(true)
  })

  it('renders icon slot with check-circle MIcon', () => {
    const wrapper = mountModal()
    const icon = wrapper.findComponent({ name: 'MIcon' })
    expect(icon.exists()).toBe(true)
    expect(icon.attributes('name')).toBe('check-circle')
  })

  it('emits hide on cancel', async () => {
    const wrapper = mountModal()
    await wrapper.find('[data-test="cancel"]').trigger('click')
    expect(wrapper.emitted('hide')).toHaveLength(1)
  })

  it('emits confirm with surveyStatus=closed payload', async () => {
    const wrapper = mountModal()
    await wrapper.find('[data-test="confirm"]').trigger('click')
    expect(wrapper.emitted('confirm')).toHaveLength(1)
    expect(wrapper.emitted('confirm')[0][0]).toEqual({ surveyStatus: 'closed' })
  })

  it('declares moduleName as required String', () => {
    expect(ConfirmCloseModal.props.moduleName.required).toBe(true)
    expect(ConfirmCloseModal.props.moduleName.type).toBe(String)
  })

  it('uses defineOptions name = ConfirmCloseModal', () => {
    expect(ConfirmCloseModal.name).toBe('ConfirmCloseModal')
  })
})
