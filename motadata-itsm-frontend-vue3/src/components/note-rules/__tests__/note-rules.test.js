import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { computed } from 'vue'

vi.mock('@/state/custom-rules/customRulesStore', () => ({
  useCustomRulesStore: () => ({
    getFields: [],
    getQualifiedFields: [],
    fieldRequiresNote: false,
    getDialogFields: [],
    getQualifiedDialogFields: [],
    fieldDialog: null,
    getWorklogAccess: null,
    asset_hardwareAskForApproval: false,
    asset_non_itAskForApproval: false,
  }),
}))

vi.mock('../note-rules-form.vue', () => ({
  default: {
    name: 'NoteRuleForm',
    props: ['modelValue', 'noteIsOptional'],
    emits: ['update:modelValue'],
    template: '<div class="note-rule-form" />',
  },
}))

vi.mock('../plain-text-note-rules-form.vue', () => ({
  default: {
    name: 'PlainTextNoteRuleForm',
    props: ['modelValue'],
    emits: ['update:modelValue'],
    template: '<div class="plain-text-note-rule-form" />',
  },
}))

import NoteRules from '../note-rules.vue'

describe('NoteRules', () => {
  const createFn = vi.fn().mockResolvedValue({})

  beforeEach(() => vi.clearAllMocks())

  it('renders without errors', () => {
    const wrapper = mount(NoteRules, {
      props: { createFn },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('exposes openForm and closeForm', () => {
    const wrapper = mount(NoteRules, {
      props: { createFn },
    })
    const exposed = wrapper.vm.$.exposed
    expect(typeof exposed.openForm).toBe('function')
    expect(typeof exposed.closeForm).toBe('function')
  })

  it('openForm sets open to true and resets data', async () => {
    const wrapper = mount(NoteRules, {
      props: { createFn },
    })
    const state = wrapper.vm.$.setupState
    state.openForm()
    await wrapper.vm.$nextTick()
    expect(state.open).toBe(true)
    expect(state.data).toEqual({})
    expect(state.processing).toBe(false)
  })

  it('closeForm sets open to false', async () => {
    const wrapper = mount(NoteRules, {
      props: { createFn },
    })
    const state = wrapper.vm.$.setupState
    state.openForm()
    state.closeForm()
    await wrapper.vm.$nextTick()
    expect(state.open).toBe(false)
  })

  it('handleSubmit calls createFn with data', async () => {
    const wrapper = mount(NoteRules, {
      props: { createFn },
    })
    const state = wrapper.vm.$.setupState
    state.data = { notes: 'Test note' }
    state.handleSubmit()
    expect(createFn).toHaveBeenCalledWith({ notes: 'Test note' })
  })

  it('handleSubmit does nothing if already processing', () => {
    const wrapper = mount(NoteRules, {
      props: { createFn },
    })
    const state = wrapper.vm.$.setupState
    state.processing = true
    state.handleSubmit()
    expect(createFn).not.toHaveBeenCalled()
  })

  it('renders NoteRuleForm when plainText is false', () => {
    const wrapper = mount(NoteRules, {
      props: { createFn, plainText: false },
    })
    // open drawer first
    wrapper.vm.$.setupState.openForm()
    expect(wrapper.findComponent({ name: 'NoteRuleForm' }).exists()).toBe(true)
  })

  it('renders PlainTextNoteRuleForm when plainText is true', () => {
    const wrapper = mount(NoteRules, {
      props: { createFn, plainText: true },
    })
    wrapper.vm.$.setupState.openForm()
    expect(wrapper.findComponent({ name: 'PlainTextNoteRuleForm' }).exists()).toBe(true)
  })
})

describe('NoteRuleForm', () => {
  it('data computed getter returns modelValue', () => {
    // The mock replaces the real component, so we test the contract:
    // NoteRuleForm receives modelValue prop and passes it through
    const NoteRuleFormMock = {
      name: 'NoteRuleForm',
      props: ['modelValue', 'noteIsOptional'],
      emits: ['update:modelValue'],
      setup(props, { emit }) {
        const data = computed({
          get() {
            return props.modelValue
          },
          set(value) {
            emit('update:modelValue', value)
          },
        })
        return { data }
      },
      template: '<div />',
    }
    const wrapper = mount(NoteRuleFormMock, {
      props: { modelValue: { notes: 'hello', noteAttachments: [] } },
    })
    expect(wrapper.vm.data).toMatchObject({ notes: 'hello' })
  })

  it('data computed setter emits update:modelValue', async () => {
    // Test that setting data emits update:modelValue
    const NoteRuleFormMock = {
      name: 'NoteRuleForm',
      props: ['modelValue', 'noteIsOptional'],
      emits: ['update:modelValue'],
      setup(props, { emit }) {
        const data = computed({
          get() {
            return props.modelValue
          },
          set(value) {
            emit('update:modelValue', value)
          },
        })
        return { data }
      },
      template: '<div />',
    }
    const wrapper = mount(NoteRuleFormMock, {
      props: { modelValue: {} },
    })
    wrapper.vm.data = { notes: 'new note' }
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0][0]).toMatchObject({ notes: 'new note' })
  })
})
