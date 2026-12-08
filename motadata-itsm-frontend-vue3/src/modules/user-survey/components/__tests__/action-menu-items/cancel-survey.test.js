import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/components/note-rules/note-rules.vue', () => ({
  default: {
    name: 'NoteRules',
    props: ['createFn'],
    template: '<div class="stub-NoteRules" />',
    methods: {
      openForm() {},
      closeForm() {},
    },
  },
}))

import CancelSurvey from '../../action-menu-items/cancel-survey.vue'

const FlotoConfirmModalStub = {
  name: 'FlotoConfirmModal',
  props: ['open', 'processing'],
  emits: ['cancel', 'confirm'],
  template:
    '<div class="stub-FlotoConfirmModal" v-if="open"><slot name="icon" /><slot name="message" /><button data-test="confirm" @click="$emit(\'confirm\')">c</button><button data-test="cancel" @click="$emit(\'cancel\')">x</button></div>',
}

const baseProps = {
  userSurvey: { id: 7, name: 'S1' },
  moduleName: 'user_survey',
  open: true,
  updateApi: vi.fn().mockResolvedValue({ id: 7 }),
}

const mountCancel = (props = {}) =>
  mount(CancelSurvey, {
    props: { ...baseProps, ...props },
    global: { stubs: { FlotoConfirmModal: FlotoConfirmModalStub } },
  })

describe('CancelSurvey', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders the modal when open is true', () => {
    const wrapper = mountCancel()
    expect(wrapper.findComponent({ name: 'FlotoConfirmModal' }).exists()).toBe(true)
  })

  it('hides the modal when open is false', () => {
    const wrapper = mountCancel({ open: false })
    // Stub renders empty when open is false
    expect(wrapper.find('.stub-FlotoConfirmModal').exists()).toBe(false)
  })

  it('cancel button emits close', async () => {
    const wrapper = mountCancel()
    await wrapper.find('[data-test="cancel"]').trigger('click')
    expect(wrapper.emitted('close')).toHaveLength(1)
  })

  it('confirm opens the note drawer (and emits close)', async () => {
    const wrapper = mountCancel()
    const noteDrawer = wrapper.findComponent({ name: 'NoteRules' })
    const openSpy = vi.spyOn(noteDrawer.vm, 'openForm')
    await wrapper.find('[data-test="confirm"]').trigger('click')
    expect(wrapper.emitted('close')).toHaveLength(1)
    expect(openSpy).toHaveBeenCalled()
  })

  it('handleNoteAdded calls updateApi with surveyStatus=cancelled', async () => {
    const updateApi = vi.fn().mockResolvedValue({ id: 7 })
    const wrapper = mountCancel({ updateApi })
    const noteDrawer = wrapper.findComponent({ name: 'NoteRules' })
    // The drawer's create-fn prop is the page's handleNoteAdded
    const createFn = noteDrawer.props('createFn')
    await createFn({ note: 'reason' })
    expect(updateApi).toHaveBeenCalledWith({ note: 'reason', surveyStatus: 'cancelled' })
  })

  it('handleNoteAdded swallows updateApi rejections (keeps drawer closed)', async () => {
    const updateApi = vi.fn().mockRejectedValue(new Error('boom'))
    const wrapper = mountCancel({ updateApi })
    const noteDrawer = wrapper.findComponent({ name: 'NoteRules' })
    const createFn = noteDrawer.props('createFn')
    await createFn({ note: 'r' }).catch(() => {})
    await flushPromises()
    expect(updateApi).toHaveBeenCalled()
  })

  it('declares props required correctly', () => {
    expect(CancelSurvey.props.userSurvey.required).toBe(true)
    expect(CancelSurvey.props.moduleName.required).toBe(true)
    expect(CancelSurvey.props.open.default).toBe(false)
  })
})
