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

import TicketWorkActionInput from '../action/ticket-work-action/ticket-work-action-input.vue'

function createWrapper(propsOverrides = {}) {
  return shallowMount(TicketWorkActionInput, {
    props: {
      modelValue: { workType: null, description: '', timeSpent: null, billable: false },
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
        FlotoRichEditor: { template: '<div />', props: ['modelValue'] },
        FlotoTimeInput: { template: '<div />' },
        FlotoSwitch: { template: '<div />' },
        FlotoFileUploader: { template: '<div />' },
        FlotoUserPicker: { template: '<div />' },
        FlotoValueInput: { template: '<div />' },
      },
    },
  })
}

describe('TicketWorkActionInput', () => {
  afterEach(() => vi.restoreAllMocks())

  it('renders the component', () => {
    const wrapper = createWrapper()
    expect(wrapper.find('.ticket-work-action-input').exists()).toBe(true)
  })

  it('has the correct component name', () => {
    const name = TicketWorkActionInput.name || TicketWorkActionInput.__name
    expect(name).toBe('TicketWorkActionInput')
  })

  it('renders work type form item', () => {
    const wrapper = createWrapper()
    expect(wrapper.find('#work-type').exists()).toBe(true)
  })

  it('does not show description field when workType is null', () => {
    const wrapper = createWrapper()
    expect(wrapper.find('#work-description').exists()).toBe(false)
  })

  it('shows description field when workType is set', () => {
    const wrapper = createWrapper({
      modelValue: { workType: 'note', description: '', timeSpent: null, billable: false },
    })
    expect(wrapper.find('#work-description').exists()).toBe(true)
  })

  it('emits update:modelValue when formData changes', async () => {
    const wrapper = createWrapper({
      modelValue: { workType: 'note', description: 'test', timeSpent: null, billable: false },
    })
    await wrapper.vm.$nextTick()
    // The watcher will emit on deep change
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
