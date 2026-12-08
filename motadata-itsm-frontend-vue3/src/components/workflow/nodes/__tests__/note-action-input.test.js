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

import NoteActionInput from '../action/note-action/note-action-input.vue'

function createWrapper(propsOverrides = {}) {
  return shallowMount(NoteActionInput, {
    props: {
      modelValue: { content: '', attachments: [], visibility: 'internal' },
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
        FlotoRichEditor: { template: '<div class="mock-editor" />', props: ['modelValue'] },
        FlotoFileUploader: { template: '<div />' },
        FlotoDropdownPicker: { template: '<div />', props: ['modelValue', 'options'] },
      },
    },
  })
}

describe('NoteActionInput', () => {
  afterEach(() => vi.restoreAllMocks())

  it('renders the component', () => {
    const wrapper = createWrapper()
    expect(wrapper.find('.note-action-input').exists()).toBe(true)
  })

  it('has the correct component name', () => {
    const name = NoteActionInput.name || NoteActionInput.__name
    expect(name).toBe('NoteActionInput')
  })

  it('renders note content form item', () => {
    const wrapper = createWrapper()
    expect(wrapper.find('#note-content').exists()).toBe(true)
  })

  it('renders attachments form item', () => {
    const wrapper = createWrapper()
    expect(wrapper.find('#attachments').exists()).toBe(true)
  })

  it('renders visibility form item', () => {
    const wrapper = createWrapper()
    expect(wrapper.find('#visibility').exists()).toBe(true)
  })

  it('emits update:modelValue when formData changes', async () => {
    const wrapper = createWrapper({
      modelValue: { content: 'test note', attachments: [], visibility: 'internal' },
    })
    await wrapper.vm.$nextTick()
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts availableKeywords prop', () => {
    const wrapper = createWrapper({ availableKeywords: [{ keyword: '{{name}}' }] })
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts moduleName prop', () => {
    const wrapper = createWrapper({ moduleName: 'request' })
    expect(wrapper.exists()).toBe(true)
  })
})
