import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k }),
}))

vi.mock('@/components/flowbuilder/helpers/option-map', () => ({
  refChoiceTypeMap: {
    dropdown: 'dropdown',
    multiSelect: 'multiSelectDropdown',
    technician: 'technician',
    attachment: 'attachment',
    attachmentField: 'attachmentField',
  },
}))

vi.mock('@/constants', () => ({
  default: { REQUEST: 'request' },
}))

import UserRefChoiceMessage from '../user-ref-choice-message.vue'

const defaultProps = {
  message: {
    message: '<p>Choose one</p>',
    inputType: 'dropdown',
    chatBrainId: 'b1',
    options: [{ response: [{ key: 'k1', text: 'Option A' }] }],
  },
}

const mountComp = (props = {}) =>
  mount(UserRefChoiceMessage, {
    props: { ...defaultProps, ...props },
  })

describe('UserRefChoiceMessage', () => {
  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('isMyMessage defaults to false', () => {
    const wrapper = mountComp()
    expect(wrapper.props('isMyMessage')).toBe(false)
  })

  it('applies my-message class when isMyMessage is true', () => {
    const wrapper = mountComp({ isMyMessage: true })
    expect(wrapper.find('.content').classes()).toContain('my-message')
  })

  it('inputType computed returns dropdown for known type', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.inputType).toBe('dropdown')
  })

  it('inputType computed returns dropdown when message has no inputType', () => {
    const wrapper = mountComp({
      message: {
        message: '',
        chatBrainId: 'b2',
        options: [{ response: [] }],
      },
    })
    const state = wrapper.vm.$.setupState
    expect(state.inputType).toBe('dropdown')
  })

  it('messageOptions returns response array from first option', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.messageOptions).toEqual([{ key: 'k1', text: 'Option A' }])
  })

  it('additionalProps returns empty object by default', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.additionalProps).toEqual({})
  })

  it('emits send-message on itemSelected with text', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.itemSelected({ text: 'Opt', id: 42 })
    const emitted = wrapper.emitted('send-message')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toEqual({
      message: 'Opt',
      chatBrainValue: 42,
      chatBrainId: 'b1',
    })
  })

  it('itemSelected does nothing when valueOption is null', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.itemSelected(null)
    expect(wrapper.emitted('send-message')).toBeFalsy()
  })

  it('formData initializes as empty object', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.formData).toEqual({})
  })

  it('fileList initializes as empty array', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.fileList).toEqual([])
  })

  it('itemSelected does not emit when multiSelectDropdown', () => {
    const wrapper = mountComp({
      message: {
        message: '',
        inputType: 'multiSelect',
        chatBrainId: 'b1',
        options: [{ response: [] }],
      },
    })
    const state = wrapper.vm.$.setupState
    state.itemSelected({ text: 'X', id: 1 })
    expect(wrapper.emitted('send-message')).toBeFalsy()
  })

  it('itemSelected uses name fallback if no text', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.itemSelected({ name: 'Name', value: 11 })
    const emitted = wrapper.emitted('send-message')
    expect(emitted[0][0]).toEqual({
      message: 'Name',
      chatBrainValue: 11,
      chatBrainId: 'b1',
    })
  })

  it('itemSelected uses label fallback when no text/name', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.itemSelected({ label: 'Lbl', key: 22 })
    const emitted = wrapper.emitted('send-message')
    expect(emitted[0][0]).toEqual({
      message: 'Lbl',
      chatBrainValue: 22,
      chatBrainId: 'b1',
    })
  })

  it('handleSend triggers multiSelect emit', () => {
    const wrapper = mountComp({
      message: {
        message: '',
        inputType: 'multiSelect',
        chatBrainId: 'b1',
        options: [{ response: [{ key: 'a', text: 'A' }, { key: 'b', text: 'B' }] }],
      },
    })
    const state = wrapper.vm.$.setupState
    state.formData = { value: ['a', 'b'] }
    state.handleSend()
    const emitted = wrapper.emitted('send-message')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0].message).toBe('A, B')
    expect(emitted[0][0].multiSelectMap).toEqual({ A: 'a', B: 'b' })
  })

  it('handleMultiSelectSend handles empty value', () => {
    const wrapper = mountComp({
      message: {
        message: '',
        inputType: 'multiSelect',
        chatBrainId: 'b1',
        options: [{ response: [] }],
      },
    })
    const state = wrapper.vm.$.setupState
    state.formData = {}
    state.handleMultiSelectSend()
    const emitted = wrapper.emitted('send-message')
    expect(emitted[0][0].message).toBe('')
  })

  it('handleSend triggers file upload for attachment', () => {
    const wrapper = mountComp({
      message: {
        message: '',
        inputType: 'attachment',
        chatBrainId: 'b1',
        options: [{ response: [] }],
      },
    })
    const state = wrapper.vm.$.setupState
    state.fileList = [
      { response: { realName: 'file1.txt', id: 1 } },
      { response: { realName: 'file2.txt', id: 2 } },
    ]
    state.handleSend()
    const emitted = wrapper.emitted('send-message')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0].message).toBe('file1.txt, file2.txt')
    expect(emitted[0][0].multiSelectMap).toEqual({ 'file1.txt': 1, 'file2.txt': 2 })
  })

  it('handleFileUpload handles attachmentField inputType', () => {
    const wrapper = mountComp({
      message: {
        message: '',
        inputType: 'attachmentField',
        chatBrainId: 'b1',
        options: [{ response: [] }],
      },
    })
    const state = wrapper.vm.$.setupState
    state.fileList = [{ response: { realName: 'a.png', id: 3 } }]
    state.handleFileUpload()
    expect(wrapper.emitted('send-message')[0][0].message).toBe('a.png')
  })

  it('additionalProps returns groupId for technician inputType', () => {
    const wrapper = mountComp({
      message: {
        message: '',
        inputType: 'technician',
        chatBrainId: 'b1',
        groupId: 42,
        options: [{ response: [] }],
      },
    })
    const state = wrapper.vm.$.setupState
    expect(state.additionalProps).toEqual({ groupId: 42 })
  })

  it('popupContainer returns document.body when no scroll-wrapper', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.popupContainer()).toBe(document.body)
  })
})
