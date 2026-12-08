import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/utils/id', () => ({
  generateId: vi.fn(() => `id-${Math.random().toString(36).slice(2)}`),
}))

vi.mock('@/components/workflow/composables/useWorkflowPickerDataLoader', () => ({
  useWorkflowPickerDataLoader: vi.fn(() => ({
    ensurePickerData: vi.fn(),
  })),
}))

// ActionInput is imported relative to action-list.vue source, mock the actual path
vi.mock('../action-input.vue', () => ({
  default: {
    name: 'ActionInput',
    props: [
      'modelValue',
      'actionOptions',
      'showLabels',
      'useDescription',
      'actionSize',
      'valueSize',
      'moduleName',
      'useCcEmail',
      'useEmailContent',
      'useSmsContent',
    ],
    emits: ['change', 'remove'],
    template: '<div class="action-input" />',
  },
}))

import ActionList from '../action-list.vue'

const makeAction = (action = 'set_status') => ({ guid: 'guid-1', action })

describe('ActionList', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  const defaultProps = {
    modelValue: [],
    actionOptions: [
      { value: 'set_status', label: 'Set Status', type: 'setValue', inputType: 'dropdown' },
    ],
  }

  it('renders without errors', () => {
    const wrapper = mount(ActionList, { props: defaultProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders one ActionInput per action in modelValue', () => {
    const wrapper = mount(ActionList, {
      props: {
        ...defaultProps,
        modelValue: [makeAction(), { guid: 'guid-2', action: 'set_priority' }],
      },
    })
    expect(wrapper.findAllComponents({ name: 'ActionInput' })).toHaveLength(2)
  })

  it('renders add button (MButton stub)', () => {
    const wrapper = mount(ActionList, { props: defaultProps })
    expect(wrapper.html()).toContain('stub-MButton')
  })

  it('addNewAction adds a new action to the list', async () => {
    const wrapper = mount(ActionList, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    state.addNewAction()
    await wrapper.vm.$nextTick()
    expect(state.actions).toHaveLength(1)
  })

  it('emits update:modelValue when action is added', async () => {
    const wrapper = mount(ActionList, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    state.addNewAction()
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0][0]).toHaveLength(1)
  })

  it('handleRemoveAction removes action by guid', async () => {
    const wrapper = mount(ActionList, {
      props: {
        ...defaultProps,
        modelValue: [makeAction(), { guid: 'guid-2', action: 'set_priority' }],
      },
    })
    const state = wrapper.vm.$.setupState
    state.handleRemoveAction('guid-1')
    await wrapper.vm.$nextTick()
    expect(state.actions).toHaveLength(1)
    expect(state.actions[0].guid).toBe('guid-2')
  })

  it('emits update:modelValue after removing action', async () => {
    const wrapper = mount(ActionList, {
      props: { ...defaultProps, modelValue: [makeAction()] },
    })
    const state = wrapper.vm.$.setupState
    state.handleRemoveAction('guid-1')
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0][0]).toHaveLength(0)
  })

  it('handleChange updates action at matching guid', async () => {
    const wrapper = mount(ActionList, {
      props: { ...defaultProps, modelValue: [makeAction()] },
    })
    const state = wrapper.vm.$.setupState
    state.handleChange('guid-1', { action: 'set_priority', value: 1 })
    await wrapper.vm.$nextTick()
    expect(state.actions[0].action).toBe('set_priority')
    expect(state.actions[0].value).toBe(1)
  })

  it('handleChange does nothing when guid not found', async () => {
    const wrapper = mount(ActionList, {
      props: { ...defaultProps, modelValue: [makeAction()] },
    })
    const state = wrapper.vm.$.setupState
    state.handleChange('nonexistent-guid', { action: 'other' })
    await wrapper.vm.$nextTick()
    expect(state.actions[0].action).toBe('set_status')
  })

  it('collectActions (exposed) returns current actions', () => {
    const wrapper = mount(ActionList, {
      props: { ...defaultProps, modelValue: [makeAction()] },
    })
    const result = wrapper.vm.collectActions()
    expect(result).toHaveLength(1)
    expect(result[0].guid).toBe('guid-1')
  })

  it('maxAllowedAction hides add button when at limit', () => {
    const wrapper = mount(ActionList, {
      props: {
        ...defaultProps,
        modelValue: [makeAction()],
        maxAllowedAction: 1,
      },
    })
    // When at limit, the v-if hides the MButton entirely
    const addBtns = wrapper.findAllComponents({ name: 'MButton' })
    // No add button should be rendered (the only MButton was for adding)
    expect(addBtns.length).toBe(0)
  })

  it('updates internal actions when modelValue prop changes', async () => {
    const wrapper = mount(ActionList, {
      props: { ...defaultProps, modelValue: [] },
    })
    await wrapper.setProps({ modelValue: [makeAction()] })
    const state = wrapper.vm.$.setupState
    expect(state.actions).toHaveLength(1)
  })
})
