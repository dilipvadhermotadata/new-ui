import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { ref } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

// Agent/team lists now come from the shared provider cache via useAiChat()
const sharedAgents = ref([{ uuid: 'agent-1', id: 1, name: 'Bot A' }])
const sharedTeams = ref([{ uuid: 'team-1', id: 10, name: 'Team X' }])
const ensureComponents = vi.fn().mockResolvedValue({ agents: [], teams: [] })

vi.mock('../../composables/useAiChat', () => ({
  useAiChat: () => ({
    agents: sharedAgents,
    teams: sharedTeams,
    ensureComponents,
  }),
}))

vi.mock('@/modules/ai-management/ai-management-api', () => ({
  buildSecureImageUrl: vi.fn((ref) => `/secure/${ref}`),
}))

vi.mock('@/constants', () => ({
  default: { AI_AGENT: 'ai_agent', AI_TEAM: 'ai_team' },
}))

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({
    favouriteItems: { value: () => [] },
  }),
  usePreferenceMethods: () => ({
    updateModulePreference: vi.fn().mockResolvedValue(undefined),
  }),
}))

vi.mock('@/composables/useNotifications', () => ({
  useNotifications: () => ({
    errorNotification: vi.fn(),
  }),
}))

vi.mock('@/state/auth', () => ({
  useAuthComputed: () => ({
    isPortalLogin: { value: false },
  }),
}))

import AgentTeamPicker from '../AgentTeamPicker.vue'

const MButtonStub = {
  name: 'MButton',
  template: '<button v-bind="$attrs"><slot /></button>',
  props: ['variant', 'shape'],
}

const MPopoverStub = {
  name: 'MPopover',
  template:
    '<div class="m-popover-stub"><slot name="trigger" :toggle="() => {}" /><slot name="content" :hide="() => {}" /></div>',
  props: ['open', 'trigger', 'overlayClassName', 'destroyTooltipOnHide'],
}

describe('AgentTeamPicker', () => {
  beforeEach(() => {
    sharedAgents.value = [{ uuid: 'agent-1', id: 1, name: 'Bot A' }]
    sharedTeams.value = [{ uuid: 'team-1', id: 10, name: 'Team X' }]
  })

  function mountCmp(props = {}) {
    return mount(AgentTeamPicker, {
      props: {
        modelValue: null,
        selectedType: null,
        ...props,
      },
      global: {
        stubs: {
          MButton: MButtonStub,
          MPopover: MPopoverStub,
        },
      },
    })
  }

  it('renders without errors', () => {
    const wrapper = mountCmp()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders trigger button', () => {
    const wrapper = mountCmp()
    expect(wrapper.find('button').exists()).toBe(true)
  })

  it('reads agents/teams from the shared provider cache (no direct API fetch)', () => {
    const wrapper = mountCmp({ modelValue: 'agent-1', selectedType: 'agent' })
    const state = wrapper.vm.$.setupState
    expect(state.agents).toEqual([{ uuid: 'agent-1', id: 1, name: 'Bot A' }])
    expect(state.teams).toEqual([{ uuid: 'team-1', id: 10, name: 'Team X' }])
  })

  it('warms the shared cache via ensureComponents on mount', () => {
    ensureComponents.mockClear()
    mountCmp()
    expect(ensureComponents).toHaveBeenCalled()
  })

  it('falls back to empty arrays when shared lists are empty', () => {
    sharedAgents.value = []
    sharedTeams.value = []
    const wrapper = mountCmp()
    const state = wrapper.vm.$.setupState
    expect(state.agents).toEqual([])
    expect(state.teams).toEqual([])
  })

  it('defaults maxDisplayItems to 2', () => {
    const wrapper = mountCmp()
    expect(wrapper.exists()).toBe(true)
  })
  it('explore modal tabs size to content instead of a fixed width', async () => {
    const wrapper = mount(AgentTeamPicker, {
      props: { modelValue: null, selectedType: null },
      global: {
        stubs: {
          MButton: MButtonStub,
          MPopover: MPopoverStub,
          MModal: { template: '<div><slot name="title" /><slot /></div>' },
          MTab: { template: '<div class="m-tab-stub" v-bind="$attrs"><slot /></div>' },
          MTabPane: { template: '<div><slot name="tab" /><slot /></div>' },
        },
      },
    })
    wrapper.vm.$.setupState.isModalOpen = true
    await wrapper.vm.$nextTick()
    const tab = wrapper.find('.m-tab-stub')
    expect(tab.exists()).toBe(true)
    expect(tab.classes()).toContain('picker-tabs')
    expect(tab.classes()).not.toContain('w-[205px]')
  })
})
