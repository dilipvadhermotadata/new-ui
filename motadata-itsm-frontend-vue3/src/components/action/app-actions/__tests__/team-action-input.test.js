import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/utils/id', () => ({
  generateId: vi.fn(() => 'mock-guid'),
}))

vi.mock('@/constants', () => ({
  default: { ASSET_MOVEMENT: 'asset_movement' },
}))

vi.mock('@/components/data-picker/email-notification-picker.vue', () => ({
  default: {
    name: 'EmailNotificationPicker',
    props: ['moduleName', 'serviceCatalogId'],
    emits: ['selected'],
    template:
      '<div class="email-notification-picker"><slot name="trigger" :toggle="() => {}" /></div>',
  },
}))

vi.mock('@/components/email-keywords/keyword-selector.vue', () => ({
  default: {
    name: 'KeywordSelector',
    props: ['availableKeywords', 'moduleName', 'subModuleName', 'placement'],
    emits: ['selected', 'hide'],
    template: '<div class="keyword-selector" />',
    setup() {
      return { handleClose: vi.fn() }
    },
  },
}))

vi.mock('@/components/placeholder-configure/placeholder-configure-input.vue', () => ({
  default: {
    name: 'PlaceholderConfigureInput',
    props: ['modelValue'],
    emits: ['update:modelValue'],
    template: '<div class="placeholder-configure-input" />',
  },
}))

vi.mock('@/editor/rich-editor.vue', () => ({
  default: {
    name: 'FlotoRichEditor',
    props: [
      'modelValue',
      'minRows',
      'maxHeight',
      'affixToolbar',
      'placeholder',
      'disallowedExtensions',
      'usePublicApi',
    ],
    emits: ['update:modelValue'],
    template: '<div class="rich-editor" />',
    setup() {
      return { addContentAtCurrentPosition: vi.fn(), focus: vi.fn() }
    },
  },
}))

import TeamActionInput from '../team-action-input.vue'

describe('TeamActionInput', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  const defaultProps = {
    modelValue: {},
    useEmailContent: true,
  }

  it('renders without errors', () => {
    const wrapper = mount(TeamActionInput, { props: defaultProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('reads notifyEmails from modelValue', () => {
    const wrapper = mount(TeamActionInput, {
      props: { ...defaultProps, modelValue: { notifyEmails: ['a@b.com'] } },
    })
    const state = wrapper.vm.$.setupState
    expect(state.notifyEmails).toEqual(['a@b.com'])
  })

  it('emits update:modelValue with notifyEmails when set', async () => {
    const wrapper = mount(TeamActionInput, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    state.notifyEmails = ['x@y.com']
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:modelValue')[0][0]).toMatchObject({ notifyEmails: ['x@y.com'] })
  })

  it('reads groupIds from modelValue', () => {
    const wrapper = mount(TeamActionInput, {
      props: { ...defaultProps, modelValue: { groupIds: [5] } },
    })
    const state = wrapper.vm.$.setupState
    expect(state.groupIds).toEqual([5])
  })

  it('emits update:modelValue with groupIds when set', async () => {
    const wrapper = mount(TeamActionInput, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    state.groupIds = [15]
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:modelValue')[0][0]).toMatchObject({ groupIds: [15] })
  })

  it('reads teamsContent from modelValue', () => {
    const wrapper = mount(TeamActionInput, {
      props: { ...defaultProps, modelValue: { teamsContent: 'Hello Teams' } },
    })
    const state = wrapper.vm.$.setupState
    expect(state.teamsContent).toBe('Hello Teams')
  })

  it('emits update:modelValue with teamsContent when set', async () => {
    const wrapper = mount(TeamActionInput, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    state.teamsContent = 'New teams content'
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:modelValue')[0][0]).toMatchObject({
      teamsContent: 'New teams content',
    })
  })

  it('emailsValidation requires when groupIds is empty', () => {
    const wrapper = mount(TeamActionInput, {
      props: { ...defaultProps, modelValue: { groupIds: [] } },
    })
    const state = wrapper.vm.$.setupState
    expect(state.emailsValidation.required).toBe(true)
  })

  it('technicianGroupValidation requires when notifyEmails is empty', () => {
    const wrapper = mount(TeamActionInput, {
      props: { ...defaultProps, modelValue: { notifyEmails: [] } },
    })
    const state = wrapper.vm.$.setupState
    expect(state.technicianGroupValidation.required).toBe(true)
  })

  it('does not render email picker when useEmail is false', () => {
    const wrapper = mount(TeamActionInput, { props: { ...defaultProps, useEmail: false } })
    expect(wrapper.find('#mock-guid-notify-emails').exists()).toBe(false)
  })

  it('handleSelectedEmailNotification emits teamsContent and configurableKeywordForTeams', async () => {
    const wrapper = mount(TeamActionInput, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    const initial = state.teamContentRenderCount
    state.handleSelectedEmailNotification({
      teamsContent: 'Template content',
      configurableKeywordListTeams: ['kw1'],
    })
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    const emitted = wrapper.emitted('update:modelValue')[0][0]
    expect(emitted.teamsContent).toBe('Template content')
    expect(emitted.configurableKeywordForTeams).toEqual(['kw1'])
    expect(state.teamContentRenderCount).toBe(initial + 1)
  })
})
