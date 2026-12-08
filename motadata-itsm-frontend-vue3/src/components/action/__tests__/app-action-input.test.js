import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { flushPromises } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/state/keyword/api', () => ({
  getKeywordsApi: vi.fn().mockResolvedValue({}),
}))

vi.mock('@/components/action/app-actions/team-action-input.vue', () => ({
  default: {
    name: 'TeamActionInput',
    props: [
      'modelValue',
      'availableKeywords',
      'parentId',
      'moduleName',
      'useEmail',
      'useTechnicianGroup',
      'useEmailContent',
    ],
    emits: ['update:modelValue'],
    template: '<div class="team-action-input" />',
  },
}))

vi.mock('@/components/action/app-actions/whatsapp-action-input.vue', () => ({
  default: {
    name: 'WhatsAppActionInput',
    props: [
      'modelValue',
      'availableKeywords',
      'parentId',
      'moduleName',
      'useEmail',
      'useTechnicianGroup',
      'useEmailContent',
    ],
    emits: ['update:modelValue'],
    template: '<div class="whatsapp-action-input" />',
  },
}))

vi.mock('@/components/action/app-actions/google-chat-action-input.vue', () => ({
  default: {
    name: 'GoogleChatActionInput',
    props: [
      'modelValue',
      'availableKeywords',
      'parentId',
      'moduleName',
      'useEmail',
      'useTechnicianGroup',
      'useEmailContent',
    ],
    emits: ['update:modelValue'],
    template: '<div class="google-chat-action-input" />',
  },
}))

import AppActionInput from '../app-action-input.vue'
import { getKeywordsApi } from '@/state/keyword/api'

const appActionSupportedData = [
  {
    appActionType: 'TEAMS',
    actionDetails: [
      { key: 'send_a_message', text: 'Send a message' },
      { key: 'send_an_notification', text: 'Send notification' },
    ],
  },
  {
    appActionType: 'WHATSAPP',
    actionDetails: [{ key: 'send_message', text: 'Send message' }],
  },
  {
    appActionType: 'GOOGLE_CHAT',
    actionDetails: [{ key: 'send_a_notification', text: 'Send notification' }],
  },
]

describe('AppActionInput', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getKeywordsApi.mockResolvedValue({})
  })

  const defaultModelValue = { appActionType: 'teams', appAction: null }

  const defaultProps = {
    modelValue: defaultModelValue,
    appActionSupportedData,
    useEmailContent: true,
    moduleName: 'request',
  }

  it('renders without errors', () => {
    const wrapper = mount(AppActionInput, { props: defaultProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('calls getKeywordsApi on mount', async () => {
    mount(AppActionInput, { props: defaultProps })
    await flushPromises()
    expect(getKeywordsApi).toHaveBeenCalledWith('request', undefined, {
      definedPropertyType: 'teams',
    })
  })

  it('appOptions computed maps appActionSupportedData to key/text options', () => {
    const wrapper = mount(AppActionInput, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    expect(state.appOptions).toEqual([
      { key: 'teams', text: 'teams' },
      { key: 'whatsapp', text: 'whatsapp' },
      { key: 'google_chat', text: 'google_chat' },
    ])
  })

  it('shows TeamActionInput when appActionType is teams and appAction is set', () => {
    const wrapper = mount(AppActionInput, {
      props: {
        ...defaultProps,
        modelValue: { appActionType: 'teams', appAction: 'send_a_message' },
      },
    })
    expect(wrapper.findComponent({ name: 'TeamActionInput' }).exists()).toBe(true)
  })

  it('does not show TeamActionInput when appAction is not set', () => {
    const wrapper = mount(AppActionInput, {
      props: { ...defaultProps, modelValue: { appActionType: 'teams', appAction: null } },
    })
    expect(wrapper.findComponent({ name: 'TeamActionInput' }).exists()).toBe(false)
  })

  it('shows WhatsAppActionInput when appActionType is whatsapp and appAction is set', () => {
    const wrapper = mount(AppActionInput, {
      props: {
        ...defaultProps,
        modelValue: { appActionType: 'whatsapp', appAction: 'send_message' },
      },
    })
    expect(wrapper.findComponent({ name: 'WhatsAppActionInput' }).exists()).toBe(true)
  })

  it('shows GoogleChatActionInput when appActionType is google_chat and appAction is set', () => {
    const wrapper = mount(AppActionInput, {
      props: {
        ...defaultProps,
        modelValue: { appActionType: 'google_chat', appAction: 'send_a_notification' },
      },
    })
    expect(wrapper.findComponent({ name: 'GoogleChatActionInput' }).exists()).toBe(true)
  })

  it('handleChange emits update:modelValue with current formData', async () => {
    const wrapper = mount(AppActionInput, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    state.handleChange()
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
  })

  it('handleAppActionChange increments appRenderCount', async () => {
    const wrapper = mount(AppActionInput, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    const initial = state.appRenderCount
    state.handleAppActionChange()
    expect(state.appRenderCount).toBe(initial + 1)
  })

  it('setDescriptionValue emits updateAppDescription with appAction label', async () => {
    const wrapper = mount(AppActionInput, {
      props: {
        ...defaultProps,
        modelValue: { appActionType: 'teams', appAction: 'send_a_message' },
      },
    })
    const state = wrapper.vm.$.setupState
    state.setDescriptionValue()
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('updateAppDescription')).toBeTruthy()
  })

  it('handleAppActionChange resets whatsapp sub-object to default shape', async () => {
    const wrapper = mount(AppActionInput, {
      props: {
        ...defaultProps,
        modelValue: {
          appActionType: 'whatsapp',
          appAction: 'send_message',
          whatsApp: { whatsAppContent: 'old', whatsAppTemplateName: 'old-tmpl' },
        },
      },
    })
    const state = wrapper.vm.$.setupState
    state.handleAppActionChange()
    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    const payload = emitted.at(-1)[0]
    expect(payload.whatsapp).toMatchObject({
      whatsAppContent: '',
      whatsAppTemplateName: '',
      notifyNumbers: [],
      technicianIds: [],
      groupIds: [],
    })
  })

  it('handleAppActionChange resets teams sub-object to default shape', async () => {
    const wrapper = mount(AppActionInput, {
      props: {
        ...defaultProps,
        modelValue: {
          appActionType: 'teams',
          appAction: 'send_a_message',
          teams: { teamsContent: 'old', notifyEmails: ['a@b.com'] },
        },
      },
    })
    const state = wrapper.vm.$.setupState
    state.handleAppActionChange()
    const payload = wrapper.emitted('update:modelValue').at(-1)[0]
    expect(payload.teams).toMatchObject({
      teamsContent: '',
      notifyEmails: [],
      groupIds: [],
      configurableKeywordForTeams: [],
    })
  })
})
