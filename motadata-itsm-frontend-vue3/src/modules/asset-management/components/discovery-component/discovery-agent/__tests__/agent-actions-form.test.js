import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k }),
}))

vi.mock('@/modules/asset-management/api/discovery-agents-api', () => ({
  getDiscoveryAgentsApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
  getUpgradeAgentApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
}))

vi.mock('@/components/data-picker/credential-profile-picker.vue', () => ({
  default: {
    name: 'CredentialProfilePicker',
    template: '<div class="stub-CredentialProfilePicker" />',
  },
}))

vi.mock('@/components/computer-selection-component/computer-selection-component.vue', () => ({
  default: {
    name: 'ComputerSelectionComponent',
    template: '<div class="stub-ComputerSelectionComponent" />',
    methods: { refresh: vi.fn() },
  },
}))

vi.mock('@/data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn((field, op, val) => ({ field, op, val })),
  buildFlatQualificationStructure: vi.fn((q) => ({ quals: q })),
}))

vi.mock('@/utils/table', () => ({
  calculateTableHeight: vi.fn(() => 400),
}))

vi.mock('@/constants', () => ({
  default: { AGENT: 'agent' },
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import AgentActionsForm from '../agent-actions-form.vue'
import { calculateTableHeight } from '@/utils/table'

const computerSelectionStub = {
  name: 'ComputerSelectionComponent',
  props: ['fetchFn', 'fetchSelectedItemFn'],
  emits: ['change'],
  template: '<div class="stub-ComputerSelectionComponent" />',
  methods: { refresh: vi.fn() },
}

const confirmModalStub = {
  name: 'FlotoConfirmModal',
  props: ['open'],
  emits: ['confirm', 'cancel'],
  template: '<div class="stub-FlotoConfirmModal"><slot name="message" /></div>',
}

const formItemStub = {
  name: 'FlotoFormItem',
  template: '<div class="stub-FlotoFormItem"><slot name="label" /><slot /></div>',
}

const defaultFormData = {
  displayName: '',
  description: '',
  agentActionType: 'upgrade_agent',
  configId: null,
  installAfterTime: null,
  expireTime: null,
  notifiedTechnicians: [],
  notifyEmails: [],
  endPointIds: [],
}

const mountForm = (props = {}) =>
  shallowMountWithPlugins(AgentActionsForm, {
    props: { formData: { ...defaultFormData }, resetForm: vi.fn(), ...props },
    global: {
      stubs: {
        ComputerSelectionComponent: computerSelectionStub,
        FlotoConfirmModal: confirmModalStub,
        FlotoFormItem: formItemStub,
      },
    },
  })

const picker = (wrapper) => wrapper.findComponent({ name: 'ComputerSelectionComponent' })
const confirmModal = (wrapper) => wrapper.findComponent({ name: 'FlotoConfirmModal' })
const isModalOpen = (wrapper) => confirmModal(wrapper).props('open')
const actionTypeOptions = (wrapper) =>
  wrapper.findAllComponents({ name: 'FlotoDropdownPicker' })[0].vm.$attrs.options

// formData is a raw object prop, so changes are applied the way the parent does: a fresh object.
const update = async (wrapper, current, patch) => {
  const next = { ...current, ...patch }
  await wrapper.setProps({ formData: next })
  return next
}

describe('AgentActionsForm', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    expect(mountForm().exists()).toBe(true)
  })

  it('renders MRow as root element', () => {
    expect(mountForm().html()).toContain('stub-MRow')
  })

  it('does not show the clear-agents confirmation initially', () => {
    expect(isModalOpen(mountForm())).toBe(false)
  })

  it('sizes the agent table from the number of selected agents', () => {
    const wrapper = mountForm({ formData: { ...defaultFormData, endPointIds: [1, 2, 3] } })
    expect(calculateTableHeight).toHaveBeenCalledWith(3)
    expect(picker(wrapper).element.parentElement.style.height).toBe('500px')
  })

  it('agentActionTypeOptions has upgrade_agent and update_credential_profile', () => {
    const keys = actionTypeOptions(mountForm()).map((o) => o.key)
    expect(keys).toContain('upgrade_agent')
    expect(keys).toContain('update_credential_profile')
  })

  it('confirming the prompt hides it and clears the selected agents', async () => {
    const formData = { ...defaultFormData, endPointIds: [1, 2] }
    const wrapper = mountForm({ formData })
    const next = await update(wrapper, formData, { agentActionType: 'update_credential_profile' })
    expect(isModalOpen(wrapper)).toBe(true)
    confirmModal(wrapper).vm.$emit('confirm')
    await wrapper.vm.$nextTick()
    expect(isModalOpen(wrapper)).toBe(false)
    expect(next.endPointIds).toEqual([])
  })

  it('cancelling the prompt hides it and restores the old value', async () => {
    const formData = { ...defaultFormData, agentActionType: 'upgrade_agent', endPointIds: [1] }
    const wrapper = mountForm({ formData })
    const next = await update(wrapper, formData, { agentActionType: 'update_credential_profile' })
    expect(isModalOpen(wrapper)).toBe(true)
    confirmModal(wrapper).vm.$emit('cancel')
    await wrapper.vm.$nextTick()
    expect(isModalOpen(wrapper)).toBe(false)
    expect(next.agentActionType).toBe('upgrade_agent')
    expect(next.endPointIds).toEqual([1])
  })

  it('shows a message for an agentActionType change', async () => {
    const formData = { ...defaultFormData, endPointIds: [1] }
    const wrapper = mountForm({ formData })
    await update(wrapper, formData, { agentActionType: 'update_credential_profile' })
    expect(confirmModal(wrapper).text()).toBe('changing_action_type_to_credential_profile')
  })

  it('offers Reboot and Shutdown as task types', () => {
    const keys = actionTypeOptions(mountForm()).map((o) => o.key)
    expect(keys).toEqual(expect.arrayContaining(['system_reboot', 'system_shutdown']))
  })

  it('fills the spec defaults when a Reboot task is opened', () => {
    const formData = { ...defaultFormData, agentActionType: 'system_reboot', endPointIds: [4] }
    mountForm({ formData })
    expect(formData).toMatchObject({
      shutdownMode: 'allow_skip_or_postpone',
      allowSkip: true,
      allowUserToPostpone: true,
      maxPostponeCount: 3,
      reminderBeforeMinutes: 15,
      notifyEveryMinutes: 5,
      notificationMessage: 'power_action_default_notification_message',
    })
    expect(formData.timeFrameSet).toMatchObject([
      { time: 3, unit: 'minutes' },
      { time: 10, unit: 'minutes' },
    ])
    // Each row needs its own guid, or the two rows share a key and a validation id.
    const guids = formData.timeFrameSet.map((interval) => interval.guid)
    expect(guids.filter(Boolean)).toHaveLength(2)
    expect(new Set(guids).size).toBe(2)
    expect(formData.endPointIds).toEqual([4])
  })

  it('keeps saved shutdown options when editing a task', () => {
    const formData = {
      ...defaultFormData,
      agentActionType: 'system_shutdown',
      shutdownMode: 'force',
      allowSkip: false,
      maxPostponeCount: 5,
    }
    mountForm({ formData })
    expect(formData.shutdownMode).toBe('force')
    expect(formData.allowSkip).toBe(false)
    expect(formData.maxPostponeCount).toBe(5)
  })

  it('offers notify-every values no longer than the reminder lead', () => {
    const formData = {
      ...defaultFormData,
      agentActionType: 'system_reboot',
      reminderBeforeMinutes: 5,
    }
    const wrapper = mountForm({ formData })
    const options = wrapper
      .findAllComponents({ name: 'FlotoDropdownPicker' })
      .find((c) => c.attributes('id') === 'notify-every-picker').vm.$attrs.options
    expect(options.map((o) => o.key)).toEqual([5])
  })

  it('lists only Windows agents for Reboot and Shutdown', async () => {
    const { getDiscoveryAgentsApi } =
      await import('@/modules/asset-management/api/discovery-agents-api')
    const formData = { ...defaultFormData, agentActionType: 'system_shutdown' }
    const wrapper = mountForm({ formData })
    await picker(wrapper).props('fetchFn')({}, { quals: [] }, 10, 0)
    expect(getDiscoveryAgentsApi.mock.calls[0][0].quals).toContainEqual({
      field: 'platform',
      op: 'in',
      val: ['windows'],
    })
  })

  it('keeps the selected agents when switching between Reboot and Shutdown', async () => {
    const formData = { ...defaultFormData, agentActionType: 'system_reboot', endPointIds: [1] }
    const wrapper = mountForm({ formData })
    const next = await update(wrapper, formData, { agentActionType: 'system_shutdown' })
    expect(isModalOpen(wrapper)).toBe(false)
    expect(next.endPointIds).toEqual([1])
  })

  it('shows a message for a configId change', async () => {
    const formData = { ...defaultFormData, endPointIds: [1], configId: 2 }
    const wrapper = mountForm({ formData })
    await update(wrapper, formData, { configId: 1 })
    expect(confirmModal(wrapper).text()).toBe('changing_credential_profile_will_clear_agents')
  })

  it('offers every Windows agent the server returns, whatever version it reports', async () => {
    const { getDiscoveryAgentsApi } =
      await import('@/modules/asset-management/api/discovery-agents-api')
    getDiscoveryAgentsApi.mockResolvedValueOnce({
      items: [
        { id: 1, agentVersion: '8.7.601' },
        { id: 2, agentVersion: '8.7.602' },
        { id: 3, agentVersion: '8.8.0' },
        { id: 4 },
      ],
      total: 4,
    })
    const formData = { ...defaultFormData, agentActionType: 'system_reboot' }
    const wrapper = mountForm({ formData })
    const page = await picker(wrapper).props('fetchFn')({}, { quals: [] }, 10, 0)
    expect(page.items.map((agent) => agent.id)).toEqual([1, 2, 3, 4])
    // Untouched total: nothing is dropped client-side, so the picker's count matches the server's.
    expect(page.total).toBe(4)
  })

  it('requires both schedule dates with the standard required|nonzero rules', () => {
    const wrapper = mountForm({
      formData: { ...defaultFormData, agentActionType: 'system_reboot' },
    })
    const dateRules = wrapper
      .findAll('.stub-FlotoFormItem')
      .filter((item) => ['start_date', 'end_date'].includes(item.attributes('label')))
      .map((item) => item.attributes('rules'))
    expect(dateRules).toEqual(['required|nonzero', 'required|nonzero'])
  })

  it('offers Announcement as a task type', () => {
    const opts = mountForm().vm.$.setupState.agentActionTypeOptions
    expect(opts.map((o) => o.key)).toContain('announcement')
  })

  it('fills the announcement defaults (Once, 1 hour, 3 times, no stop) for a new Announcement', () => {
    const formData = { ...defaultFormData, agentActionType: 'announcement' }
    mountForm({ formData })
    expect(formData.announcementConfig).toEqual({
      showMode: 'once',
      repeatEvery: 1,
      repeatUnit: 'hours',
      numberOfTimes: 3,
      allowDontShowAgain: false,
    })
  })

  it('fills the repeat defaults when a one-time draft comes back with them as 0', () => {
    const formData = {
      ...defaultFormData,
      agentActionType: 'announcement',
      announcementConfig: { title: 'T', showMode: 'once', repeatEvery: 0, numberOfTimes: 0 },
    }
    mountForm({ formData })
    expect(formData.announcementConfig).toMatchObject({ repeatEvery: 1, numberOfTimes: 3 })
  })

  it('keeps saved announcement settings when editing a draft', () => {
    const formData = {
      ...defaultFormData,
      agentActionType: 'announcement',
      announcementConfig: { title: 'T', message: 'M', showMode: 'repeat', numberOfTimes: 7 },
    }
    mountForm({ formData })
    expect(formData.announcementConfig).toMatchObject({
      title: 'T',
      message: 'M',
      showMode: 'repeat',
      numberOfTimes: 7,
      repeatUnit: 'hours',
    })
  })

  it('shows the announcement fields with the spec limits, repeat fields only for Repeat', async () => {
    const formData = { ...defaultFormData, agentActionType: 'announcement' }
    const wrapper = mountForm({ formData })
    const rulesOf = (label) =>
      wrapper
        .findAll('.stub-FlotoFormItem')
        .find((item) => item.attributes('label') === label)
        ?.attributes('rules')
    expect(rulesOf('title')).toBe('required|max:70')
    expect(rulesOf('message')).toBe('required|max:5000')
    expect(rulesOf('repeat_every')).toBeUndefined()

    formData.announcementConfig.showMode = 'repeat'
    await wrapper.setProps({ formData: { ...formData } })
    expect(rulesOf('repeat_every')).toBe('required|nonzero|min_value:1')
    expect(rulesOf('number_of_times')).toBe('required|min_value:2|max_value:10')
  })

  it('lists agents of every platform for an Announcement', async () => {
    const { getDiscoveryAgentsApi } =
      await import('@/modules/asset-management/api/discovery-agents-api')
    const formData = { ...defaultFormData, agentActionType: 'announcement' }
    const state = mountForm({ formData }).vm.$.setupState
    expect(state.showAgentPicker).toBe(true)
    await state.agentPicker.fetchFn({}, { quals: [] }, 10, 0)
    const quals = getDiscoveryAgentsApi.mock.calls[0][0].quals
    expect(quals.some((q) => q.field === 'platform')).toBe(false)
  })

  describe('agent fetchers', () => {
    let api
    beforeEach(async () => {
      api = await import('@/modules/asset-management/api/discovery-agents-api')
    })

    it('queries discovery agents by id when the picker changes, excluding archived', async () => {
      const wrapper = mountForm({
        formData: { ...defaultFormData, agentActionType: 'system_reboot' },
      })
      picker(wrapper).vm.$emit('change', [1, 2])
      expect(api.getDiscoveryAgentsApi).toHaveBeenCalledWith(
        { quals: [{ field: 'id', op: 'in', val: [1, 2] }] },
        {},
        1000,
        0,
        { excludeArchivedAgent: true }
      )
      picker(wrapper).vm.$emit('change')
      expect(api.getDiscoveryAgentsApi.mock.calls[1][0].quals[0].val).toEqual([])
    })

    it('queries upgrade agents by id when the upgrade picker changes', async () => {
      const wrapper = mountForm()
      picker(wrapper).vm.$emit('change', [3])
      expect(api.getUpgradeAgentApi).toHaveBeenCalledWith(
        { quals: [{ field: 'id', op: 'in', val: [3] }] },
        1000,
        0,
        { excludeArchivedAgent: true }
      )
      expect(api.getDiscoveryAgentsApi).not.toHaveBeenCalled()
    })

    it('selects the upgrade picker functions for upgrade_agent', async () => {
      const wrapper = mountForm()
      await picker(wrapper).props('fetchFn')({ excludedIds: [9] }, { quals: [{ a: 1 }] }, 5, 0)
      expect(api.getUpgradeAgentApi.mock.calls[0][0].quals).toEqual([
        { a: 1 },
        { field: 'id', op: 'not_in', val: [9] },
      ])
      await picker(wrapper).props('fetchSelectedItemFn')({ ids: [4] }, undefined, 5, 0)
      expect(api.getUpgradeAgentApi.mock.calls[1][0].quals).toEqual([
        { field: 'id', op: 'in', val: [4] },
      ])
      expect(api.getDiscoveryAgentsApi).not.toHaveBeenCalled()
    })

    it('builds credential profile query with ids, config and mobile exclusion', async () => {
      const formData = {
        ...defaultFormData,
        agentActionType: 'update_credential_profile',
        configId: 7,
      }
      const wrapper = mountForm({ formData })
      expect(picker(wrapper).exists()).toBe(true)
      await picker(wrapper).props('fetchFn')({ ids: [1], excludedIds: [2] }, { quals: [] }, 10, 0)
      const quals = api.getDiscoveryAgentsApi.mock.calls[0][0].quals
      expect(quals).toEqual([
        { field: 'id', op: 'not_in', val: [2] },
        { field: 'id', op: 'in', val: [1] },
        { field: 'credentialProfileId', op: 'not_equal', val: 7 },
        { field: 'platform', op: 'not_in', val: ['ios', 'android'] },
      ])
    })

    it('hides the agent picker for credential profile until a profile is chosen', () => {
      const wrapper = mountForm({
        formData: { ...defaultFormData, agentActionType: 'update_credential_profile' },
      })
      expect(picker(wrapper).exists()).toBe(false)
    })

    it('credential profile query without a profile only excludes mobile platforms', async () => {
      const formData = {
        ...defaultFormData,
        agentActionType: 'update_credential_profile',
        configId: 7,
      }
      const wrapper = mountForm({ formData })
      const fetchFn = picker(wrapper).props('fetchFn')
      // The fetcher reads the live configId, so clearing it afterwards drops that qualifier.
      await update(wrapper, formData, { configId: null })
      await fetchFn({}, undefined, 10, 0)
      expect(api.getDiscoveryAgentsApi.mock.calls[0][0].quals).toEqual([
        { field: 'platform', op: 'not_in', val: ['ios', 'android'] },
      ])
    })

    it('fetches selected credential-profile agents by ids', async () => {
      const wrapper = mountForm({
        formData: { ...defaultFormData, agentActionType: 'system_reboot' },
      })
      const data = await picker(wrapper).props('fetchSelectedItemFn')(
        { ids: [5] },
        { quals: [{ x: 1 }] },
        3,
        0
      )
      expect(data).toEqual({ items: [], total: 0 })
      expect(api.getDiscoveryAgentsApi.mock.calls[0][0].quals).toEqual([
        { x: 1 },
        { field: 'id', op: 'in', val: [5] },
      ])
    })

    it('builds quals when criterias has none and ignores missing excluded ids', async () => {
      const wrapper = mountForm()
      const fetchFn = picker(wrapper).props('fetchFn')
      await fetchFn({ excludedIds: [1] }, {}, 10, 0)
      expect(api.getUpgradeAgentApi.mock.calls[0][0].quals).toEqual([
        { field: 'id', op: 'not_in', val: [1] },
      ])
      await fetchFn({ excludedIds: null }, { quals: [] }, 10, 0)
      expect(api.getUpgradeAgentApi.mock.calls[1][0].quals).toEqual([])
    })

    it('power actions use the windows picker with selected-item fetcher', async () => {
      const wrapper = mountForm({
        formData: { ...defaultFormData, agentActionType: 'system_reboot' },
      })
      await picker(wrapper).props('fetchFn')({ excludedIds: [8] }, undefined, 10, 0)
      expect(api.getDiscoveryAgentsApi.mock.calls[0][0].quals).toEqual([
        { field: 'id', op: 'not_in', val: [8] },
        { field: 'platform', op: 'in', val: ['windows'] },
      ])
      picker(wrapper).vm.$emit('change', [8])
      expect(api.getDiscoveryAgentsApi).toHaveBeenCalledTimes(2)
    })
  })

  describe('field change handling', () => {
    it('asks for confirmation when type changes while agents are selected', async () => {
      const formData = { ...defaultFormData, endPointIds: [1] }
      const wrapper = mountForm({ formData })
      const next = await update(wrapper, formData, { agentActionType: 'update_credential_profile' })
      expect(isModalOpen(wrapper)).toBe(true)
      expect(confirmModal(wrapper).text()).toBe('changing_action_type_to_credential_profile')
      confirmModal(wrapper).vm.$emit('confirm')
      await wrapper.vm.$nextTick()
      expect(next.endPointIds).toEqual([])
      expect(confirmModal(wrapper).text()).toBe('')
    })

    it('clears agents immediately when none are selected', async () => {
      const formData = { ...defaultFormData, endPointIds: undefined }
      const wrapper = mountForm({ formData })
      const next = await update(wrapper, formData, { configId: 1 })
      expect(next.endPointIds).toEqual([])
      expect(isModalOpen(wrapper)).toBe(false)
      await wrapper.vm.$nextTick()
      expect(computerSelectionStub.methods.refresh).toHaveBeenCalled()
    })

    it('skips confirmation for a pre-filled action type', () => {
      const wrapper = mountForm({ formData: { ...defaultFormData, endPointIds: [1] } })
      expect(isModalOpen(wrapper)).toBe(false)
    })

    it('does not prompt again for the revert made by cancelling', async () => {
      const formData = { ...defaultFormData, endPointIds: [1] }
      const wrapper = mountForm({ formData })
      const changed = await update(wrapper, formData, {
        agentActionType: 'update_credential_profile',
      })
      confirmModal(wrapper).vm.$emit('cancel')
      await wrapper.vm.$nextTick()
      // The parent's reactive formData now reports the reverted value to the watcher.
      const reverted = await update(wrapper, changed, {})
      expect(reverted.agentActionType).toBe('upgrade_agent')
      expect(isModalOpen(wrapper)).toBe(false)
      // The suppression is one-shot: the next real change prompts again.
      await update(wrapper, reverted, { agentActionType: 'system_reboot' })
      expect(isModalOpen(wrapper)).toBe(true)
    })

    it('cancelling does nothing when no change is pending', async () => {
      const formData = { ...defaultFormData }
      const wrapper = mountForm({ formData })
      confirmModal(wrapper).vm.$emit('cancel')
      await wrapper.vm.$nextTick()
      expect(isModalOpen(wrapper)).toBe(false)
      expect(formData.agentActionType).toBe('upgrade_agent')
    })

    it('picks the right confirmation message per field transition', async () => {
      const upgrade = { ...defaultFormData, endPointIds: [1] }
      const wrapper = mountForm({ formData: upgrade })
      const credential = await update(wrapper, upgrade, {
        agentActionType: 'update_credential_profile',
      })
      expect(confirmModal(wrapper).text()).toBe('changing_action_type_to_credential_profile')
      const back = await update(wrapper, credential, { agentActionType: 'upgrade_agent' })
      expect(confirmModal(wrapper).text()).toBe('changing_action_type_to_agent_upgrade')
      await update(wrapper, back, { agentActionType: 'system_reboot' })
      expect(confirmModal(wrapper).text()).toBe('changing_task_type_will_clear_agents')
    })

    it('reacts to the action type watcher when agents are selected', async () => {
      const formData = { ...defaultFormData, endPointIds: [1] }
      const wrapper = mountForm({ formData })
      await update(wrapper, formData, { agentActionType: 'update_credential_profile' })
      expect(isModalOpen(wrapper)).toBe(true)
    })

    it('reacts to configId changes', async () => {
      const formData = { ...defaultFormData, endPointIds: [1] }
      const wrapper = mountForm({ formData })
      const next = await update(wrapper, formData, { configId: 3 })
      expect(isModalOpen(wrapper)).toBe(true)
      confirmModal(wrapper).vm.$emit('cancel')
      await wrapper.vm.$nextTick()
      expect(next.configId).toBeNull()
    })

    it('shows a hint for the selected shutdown mode', () => {
      const hintFor = (shutdownMode) =>
        mountForm({
          formData: { ...defaultFormData, agentActionType: 'system_reboot', shutdownMode },
        }).text()
      expect(hintFor('force')).toContain('shutdown_mode_force_hint')
      expect(mountForm({ formData: { ...defaultFormData } }).text()).not.toContain('shutdown_mode_')
    })

    it('falls back to defaults for zeroed power-action ints', () => {
      const formData = {
        ...defaultFormData,
        agentActionType: 'system_reboot',
        maxPostponeCount: 0,
        reminderBeforeMinutes: 0,
        notifyEveryMinutes: 0,
        notificationMessage: '',
        timeFrameSet: [{ time: 1, unit: 'minutes', guid: 'g1' }],
      }
      mountForm({ formData })
      expect(formData).toMatchObject({
        maxPostponeCount: 3,
        reminderBeforeMinutes: 15,
        notifyEveryMinutes: 5,
        notificationMessage: 'power_action_default_notification_message',
      })
      expect(formData.timeFrameSet[0].guid).toBe('g1')
    })
  })
})
