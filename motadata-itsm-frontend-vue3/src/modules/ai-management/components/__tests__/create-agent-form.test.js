import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

const mockErrorNotification = vi.fn()
vi.mock('@/composables/useNotifications', () => ({
  useNotifications: () => ({ errorNotification: mockErrorNotification, successToast: vi.fn(), errorToast: vi.fn() }),
}))

vi.mock('../general-section.vue', () => ({ default: { name: 'GeneralSection', template: '<div />' } }))
vi.mock('../agent-operating-principles-section.vue', () => ({ default: { name: 'AgentOperatingPrinciplesSection', template: '<div />' } }))
vi.mock('../knowledge-tools-section.vue', () => ({ default: { name: 'KnowledgeToolsSection', template: '<div />' } }))
vi.mock('../interactive-actions-section.vue', () => ({ default: { name: 'InteractiveActionsSection', template: '<div />' } }))
vi.mock('../responsible-ai-section.vue', () => ({ default: { name: 'ResponsibleAISection', template: '<div />' } }))

import CreateAgentForm from '../create-agent-form.vue'

const globalStubs = {
  FlotoForm: {
    template: '<form><slot /><slot name="submit" /></form>',
    methods: { validate: vi.fn(), submit: vi.fn() },
  },
  MCollapse: { template: '<div><slot /></div>' },
  MCollapsePanel: {
    template: '<div><slot name="header" /><slot /></div>',
  },
  MRow: { template: '<div><slot /></div>' },
  MCol: { template: '<div><slot /></div>' },
  MButton: { template: '<button><slot /></button>' },
  MIcon: { template: '<i />' },
}

describe('CreateAgentForm', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  const mount = (props = {}) =>
    shallowMount(CreateAgentForm, { props, global: { stubs: globalStubs } })

  it('renders', () => {
    expect(mount().exists()).toBe(true)
  })

  it('setActiveKey updates activeKey', () => {
    const wrapper = mount()
    wrapper.vm.$.setupState.setActiveKey('operating-principles')
    expect(wrapper.vm.$.setupState.activeKey).toBe('operating-principles')
  })

  it('getSectionDisabled returns true when disabled prop', () => {
    const wrapper = mount({ disabled: true })
    expect(wrapper.vm.$.setupState.getSectionDisabled('general')).toBe(true)
  })

  it('getSectionDisabled returns true for oob disabled sections', () => {
    const wrapper = mount({ isOob: true })
    expect(wrapper.vm.$.setupState.getSectionDisabled('general')).toBe(true)
    expect(wrapper.vm.$.setupState.getSectionDisabled('operating-principles')).toBe(true)
    expect(wrapper.vm.$.setupState.getSectionDisabled('knowledge-tools')).toBe(false)
  })

  it('getSectionDisabled returns false for non-oob sections', () => {
    const wrapper = mount()
    expect(wrapper.vm.$.setupState.getSectionDisabled('general')).toBe(false)
  })

  it('getSectionOobMode returns true for oob partial sections', () => {
    const wrapper = mount({ isOob: true })
    expect(wrapper.vm.$.setupState.getSectionOobMode('knowledge-tools')).toBe(true)
    expect(wrapper.vm.$.setupState.getSectionOobMode('responsible-ai')).toBe(true)
    expect(wrapper.vm.$.setupState.getSectionOobMode('general')).toBe(false)
  })

  it('isSectionComplete: general true when name set', () => {
    const wrapper = mount({ modelValue: { name: 'Agent' } })
    expect(wrapper.vm.$.setupState.isSectionComplete('general')).toBeTruthy()
  })

  it('isSectionComplete: general false when name blank', () => {
    const wrapper = mount({ modelValue: { name: '  ' } })
    expect(Boolean(wrapper.vm.$.setupState.isSectionComplete('general'))).toBe(false)
  })

  it('isSectionComplete: operating-principles requires persona/goal/instruction', () => {
    const wrapper = mount({
      modelValue: { persona: 'p', goal: 'g', instruction: 'i' },
    })
    expect(wrapper.vm.$.setupState.isSectionComplete('operating-principles')).toBeTruthy()
  })

  it('isSectionComplete: operating-principles false missing fields', () => {
    const wrapper = mount({ modelValue: { persona: 'p' } })
    expect(Boolean(wrapper.vm.$.setupState.isSectionComplete('operating-principles'))).toBe(false)
  })

  it('isSectionComplete: interactive-actions ok with welcomeMessage and actions', () => {
    const wrapper = mount({
      modelValue: { welcomeMessage: 'hi', suggestedActions: [{ id: 1 }] },
    })
    expect(wrapper.vm.$.setupState.isSectionComplete('interactive-actions')).toBeTruthy()
  })

  it('isSectionComplete: responsible-ai complete', () => {
    const wrapper = mount({
      modelValue: {
        restrictedWords: ['x'],
        restrictedTopics: ['y'],
        piiConfig: { enabled: true, entities: ['EMAIL'] },
      },
    })
    expect(wrapper.vm.$.setupState.isSectionComplete('responsible-ai')).toBeTruthy()
  })

  it('isSectionComplete: knowledge-tools complete', () => {
    const wrapper = mount({
      modelValue: { aiKnowledgeRetrievalConfig: { aiKnowledgeSetIds: [1] } },
    })
    expect(wrapper.vm.$.setupState.isSectionComplete('knowledge-tools')).toBeTruthy()
  })

  it('isSectionComplete: returns true for unknown section', () => {
    const wrapper = mount()
    expect(wrapper.vm.$.setupState.isSectionComplete('unknown')).toBe(true)
  })

  it('handleSubmit emits submit', () => {
    const wrapper = mount({ modelValue: { name: 'A' } })
    wrapper.vm.$.setupState.handleSubmit()
    expect(wrapper.emitted('submit')).toEqual([[{ name: 'A' }]])
  })

  it('submit invokes errorNotification when validation fails', () => {
    const wrapper = mount({ modelValue: {} })
    wrapper.vm.submit()
    expect(mockErrorNotification).toHaveBeenCalled()
  })

  it('submit calls formRef.submit when validation passes', () => {
    const wrapper = mount({
      modelValue: {
        name: 'A',
        persona: 'p',
        goal: 'g',
        instruction: 'i',
      },
    })
    const submitSpy = vi.fn()
    wrapper.vm.$.setupState.formRef = { submit: submitSpy, validate: vi.fn() }
    wrapper.vm.submit()
    expect(submitSpy).toHaveBeenCalled()
  })

  it('submit does not require instruction (optional field)', () => {
    const wrapper = mount({ modelValue: { name: 'A', persona: 'p', goal: 'g' } })
    const submitSpy = vi.fn()
    wrapper.vm.$.setupState.formRef = { submit: submitSpy, validate: vi.fn() }
    wrapper.vm.submit()
    expect(mockErrorNotification).not.toHaveBeenCalled()
    expect(submitSpy).toHaveBeenCalled()
  })

  it('formData getter returns modelValue', () => {
    const wrapper = mount({ modelValue: { name: 'X' } })
    expect(wrapper.vm.$.setupState.formData).toEqual({ name: 'X' })
  })

  it('formData setter emits update:modelValue', () => {
    const wrapper = mount()
    wrapper.vm.$.setupState.formData = { name: 'NEW' }
    expect(wrapper.emitted('update:modelValue')[0]).toEqual([{ name: 'NEW' }])
  })

  it('sections has 5 entries', () => {
    const wrapper = mount()
    expect(wrapper.vm.$.setupState.sections).toHaveLength(5)
  })
})
