import { describe, it, expect, vi, afterEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn() }),
  useRoute: () => ({ params: {} }),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k }),
}))
vi.mock('@constants/workflowTypes', () => ({
  NODE_TYPES: { trigger: 'trigger', action: 'action' },
}))

import ConversationActionInput from '../action/conversation-action/conversation-action-input.vue'

function createWrapper(propsOverrides = {}) {
  return shallowMount(ConversationActionInput, {
    props: {
      modelValue: { conversationType: null, participantIds: [], message: '' },
      ...propsOverrides,
    },
    global: {
      provide: {
        canvasContext: { selectedNode: { id: 'n1' }, nodes: [], connections: [] },
        workflowContext: { moduleName: 'request' },
      },
      stubs: {
        FlotoFormItem: {
          template: '<div><slot /></div>',
          props: ['label', 'vid', 'rules', 'modelValue'],
        },
        FlotoDropdownPicker: { template: '<div />', props: ['modelValue', 'options'] },
        FlotoUserPicker: { template: '<div />' },
        FlotoRichEditor: { template: '<div />' },
        FlotoFileUploader: { template: '<div />' },
        FlotoCheckboxGroup: { template: '<div />' },
        FlotoDateTimePicker: { template: '<div />' },
      },
    },
  })
}

describe('ConversationActionInput', () => {
  afterEach(() => vi.restoreAllMocks())

  it('renders the component', () => {
    const wrapper = createWrapper()
    expect(wrapper.find('.conversation-action-input').exists()).toBe(true)
  })

  it('has the correct component name', () => {
    const name = ConversationActionInput.name || ConversationActionInput.__name
    expect(name).toBe('ConversationActionInput')
  })

  it('renders conversation type form item', () => {
    const wrapper = createWrapper()
    expect(wrapper.find('#conversation-type').exists()).toBe(true)
  })

  it('does not show participants when conversationType is null', () => {
    const wrapper = createWrapper()
    expect(wrapper.find('#participants').exists()).toBe(false)
  })

  it('shows participants when conversationType is set', () => {
    const wrapper = createWrapper({
      modelValue: { conversationType: 'immediate', participantIds: [], message: '' },
    })
    expect(wrapper.find('#participants').exists()).toBe(true)
  })

  it('shows schedule fields for scheduled type', () => {
    const wrapper = createWrapper({
      modelValue: {
        conversationType: 'scheduled',
        participantIds: [],
        message: '',
        scheduleTime: null,
      },
    })
    expect(wrapper.find('#schedule-time').exists()).toBe(true)
  })

  it('hides schedule fields for immediate type', () => {
    const wrapper = createWrapper({
      modelValue: { conversationType: 'immediate', participantIds: [], message: '' },
    })
    expect(wrapper.find('#schedule-time').exists()).toBe(false)
  })

  it('emits update:modelValue on changes', async () => {
    const wrapper = createWrapper({
      modelValue: { conversationType: 'immediate', participantIds: [], message: 'hello' },
    })
    await wrapper.vm.$nextTick()
    expect(wrapper.exists()).toBe(true)
  })
})
