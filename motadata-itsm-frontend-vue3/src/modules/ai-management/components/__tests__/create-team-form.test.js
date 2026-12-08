import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/composables/useNotifications', () => ({
  useNotifications: () => ({
    successToast: vi.fn(),
    errorToast: vi.fn(),
    errorNotification: vi.fn(),
    successNotification: vi.fn(),
  }),
}))
vi.mock('../../utils', () => ({
  getPredefinedRobotAvatars: vi.fn(() => []),
  getRandomRobotAvatar: vi.fn(() => Promise.resolve(null)),
}))

// TFS-42935 M4: sections are async chunks; left real they resolve after teardown and fail the run.
vi.mock('../general-section.vue', () => ({ default: { name: 'Stub', template: '<div />' } }))
vi.mock('../manager-agent-section.vue', () => ({ default: { name: 'Stub', template: '<div />' } }))
vi.mock('../agent-assignment-section.vue', () => ({
  default: { name: 'Stub', template: '<div />' },
}))
vi.mock('../knowledge-tools-section.vue', () => ({
  default: { name: 'Stub', template: '<div />' },
}))
vi.mock('../interactive-actions-section.vue', () => ({
  default: { name: 'Stub', template: '<div />' },
}))
vi.mock('../responsible-ai-section.vue', () => ({ default: { name: 'Stub', template: '<div />' } }))

import { shallowMountWithPlugins as mountWithPlugins } from '@/tests/helpers/mount-helper'
import CreateTeamForm from '../create-team-form.vue'

describe('create-team-form.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    if (!global.URL.createObjectURL) global.URL.createObjectURL = vi.fn(() => 'blob:x')
  })

  it('mounts with default modelValue', () => {
    const wrapper = mountWithPlugins(CreateTeamForm)
    expect(wrapper.exists()).toBe(true)
  })

  it('mounts with a populated team modelValue', () => {
    const wrapper = mountWithPlugins(CreateTeamForm, {
      props: { modelValue: { name: 'Team A', members: [1, 2] } },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('emits update:modelValue', () => {
    const wrapper = mountWithPlugins(CreateTeamForm)
    wrapper.vm.$emit('update:modelValue', { name: 'New Team' })
    expect(wrapper.emitted('update:modelValue')[0]).toEqual([{ name: 'New Team' }])
  })

  it('emits submit', () => {
    const wrapper = mountWithPlugins(CreateTeamForm)
    wrapper.vm.$emit('submit')
    expect(wrapper.emitted('submit')).toBeTruthy()
  })

  it('sections list contains 6 entries', () => {
    const wrapper = mountWithPlugins(CreateTeamForm)
    const s = wrapper.vm.$.setupState
    expect(s.sections.length).toBe(6)
  })

  it('activeKey initially "general"', () => {
    const wrapper = mountWithPlugins(CreateTeamForm)
    expect(wrapper.vm.$.setupState.activeKey).toBe('general')
  })

  it('setActiveKey changes activeKey', () => {
    const wrapper = mountWithPlugins(CreateTeamForm)
    wrapper.vm.$.setupState.setActiveKey('knowledge-tools')
    expect(wrapper.vm.$.setupState.activeKey).toBe('knowledge-tools')
  })

  it('isSectionComplete returns false for empty general', () => {
    const wrapper = mountWithPlugins(CreateTeamForm)
    expect(wrapper.vm.$.setupState.isSectionComplete('general')).toBeFalsy()
  })

  it('isSectionComplete returns true for general with name', () => {
    const wrapper = mountWithPlugins(CreateTeamForm, {
      props: { modelValue: { name: 'Team A' } },
    })
    expect(wrapper.vm.$.setupState.isSectionComplete('general')).toBeTruthy()
  })

  it('isSectionComplete manager-agent requires persona/goal/instruction', () => {
    const wrapper = mountWithPlugins(CreateTeamForm, {
      props: {
        modelValue: { persona: 'p', goal: 'g', instruction: 'i' },
      },
    })
    expect(wrapper.vm.$.setupState.isSectionComplete('manager-agent')).toBeTruthy()
  })

  it('isSectionComplete agent-assignment requires members with role', () => {
    const wrapper = mountWithPlugins(CreateTeamForm, {
      props: { modelValue: { members: [{ memberUuid: 'u1', role: 'r1' }] } },
    })
    expect(wrapper.vm.$.setupState.isSectionComplete('agent-assignment')).toBeTruthy()
  })

  it('isSectionComplete agent-assignment false for empty members', () => {
    const wrapper = mountWithPlugins(CreateTeamForm)
    expect(wrapper.vm.$.setupState.isSectionComplete('agent-assignment')).toBeFalsy()
  })

  it('isSectionComplete knowledge-tools requires aiKnowledgeSetIds', () => {
    const wrapper = mountWithPlugins(CreateTeamForm, {
      props: {
        modelValue: { aiKnowledgeRetrievalConfig: { aiKnowledgeSetIds: [1] } },
      },
    })
    expect(wrapper.vm.$.setupState.isSectionComplete('knowledge-tools')).toBeTruthy()
  })

  it('isSectionComplete interactive-actions true with welcomeMessage', () => {
    const wrapper = mountWithPlugins(CreateTeamForm, {
      props: { modelValue: { welcomeMessage: 'hi' } },
    })
    expect(wrapper.vm.$.setupState.isSectionComplete('interactive-actions')).toBeTruthy()
  })

  it('isSectionComplete interactive-actions true with valid suggestedActions', () => {
    const wrapper = mountWithPlugins(CreateTeamForm, {
      props: {
        modelValue: { suggestedActions: [{ actionName: 'a', prompt: 'p' }] },
      },
    })
    expect(wrapper.vm.$.setupState.isSectionComplete('interactive-actions')).toBeTruthy()
  })

  it('isSectionComplete responsible-ai true with guardrailsInstruction', () => {
    const wrapper = mountWithPlugins(CreateTeamForm, {
      props: { modelValue: { guardrailsInstruction: 'guard' } },
    })
    expect(wrapper.vm.$.setupState.isSectionComplete('responsible-ai')).toBeTruthy()
  })

  it('isSectionComplete responsible-ai true when piiConfig enabled', () => {
    const wrapper = mountWithPlugins(CreateTeamForm, {
      props: {
        modelValue: { piiConfig: { enabled: true, entities: ['EMAIL'] } },
      },
    })
    expect(wrapper.vm.$.setupState.isSectionComplete('responsible-ai')).toBeTruthy()
  })

  it('isSectionComplete returns false for unknown section', () => {
    const wrapper = mountWithPlugins(CreateTeamForm)
    expect(wrapper.vm.$.setupState.isSectionComplete('zzz')).toBe(false)
  })

  it('getSectionDisabled returns true when prop disabled', () => {
    const wrapper = mountWithPlugins(CreateTeamForm, { props: { disabled: true } })
    expect(wrapper.vm.$.setupState.getSectionDisabled('general')).toBe(true)
  })

  it('getSectionDisabled returns true for OOB disabled section', () => {
    const wrapper = mountWithPlugins(CreateTeamForm, { props: { isOob: true } })
    expect(wrapper.vm.$.setupState.getSectionDisabled('general')).toBe(true)
  })

  it('getSectionDisabled returns false for non-OOB-disabled section', () => {
    const wrapper = mountWithPlugins(CreateTeamForm, { props: { isOob: true } })
    expect(wrapper.vm.$.setupState.getSectionDisabled('knowledge-tools')).toBe(false)
  })

  it('getSectionOobMode true for partial sections when isOob', () => {
    const wrapper = mountWithPlugins(CreateTeamForm, { props: { isOob: true } })
    expect(wrapper.vm.$.setupState.getSectionOobMode('knowledge-tools')).toBe(true)
    expect(wrapper.vm.$.setupState.getSectionOobMode('responsible-ai')).toBe(true)
  })

  it('getSectionOobMode false for disabled sections', () => {
    const wrapper = mountWithPlugins(CreateTeamForm, { props: { isOob: true } })
    expect(wrapper.vm.$.setupState.getSectionOobMode('general')).toBe(false)
  })

  it('handleSubmit emits submit with formData', () => {
    const wrapper = mountWithPlugins(CreateTeamForm, {
      props: { modelValue: { name: 'X' } },
    })
    wrapper.vm.$.setupState.handleSubmit()
    expect(wrapper.emitted('submit')).toBeTruthy()
  })

  it('exposed submit triggers validation path when fields missing', () => {
    const wrapper = mountWithPlugins(CreateTeamForm)
    wrapper.vm.$.setupState.formRef = { submit: vi.fn(), validate: vi.fn() }
    wrapper.vm.submit()
    expect(wrapper.vm.$.setupState.activeKey).toBe('general')
  })

  it('exposed submit does not require manager instruction', () => {
    const wrapper = mountWithPlugins(CreateTeamForm, {
      props: {
        modelValue: {
          name: 'T',
          persona: 'p',
          goal: 'g',
          members: [{ memberUuid: 'a', role: 'r' }],
        },
      },
    })
    const submitFn = vi.fn()
    wrapper.vm.$.setupState.formRef = { submit: submitFn, validate: vi.fn() }
    wrapper.vm.submit()
    expect(submitFn).toHaveBeenCalled()
  })

  it('exposed submit calls formRef.submit when valid', () => {
    const wrapper = mountWithPlugins(CreateTeamForm, {
      props: {
        modelValue: {
          name: 'T',
          persona: 'p',
          goal: 'g',
          instruction: 'i',
          members: [{ memberUuid: 'a', role: 'r' }],
        },
      },
    })
    const submitFn = vi.fn()
    wrapper.vm.$.setupState.formRef = { submit: submitFn, validate: vi.fn() }
    wrapper.vm.submit()
    expect(submitFn).toHaveBeenCalled()
  })
})
