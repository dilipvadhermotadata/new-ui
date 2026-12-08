import { describe, it, expect, vi, beforeEach } from 'vitest'
import { reactive, nextTick, h } from 'vue'
import { flushPromises } from '@vue/test-utils'

const mocks = vi.hoisted(() => ({
  getAgents: vi.fn(),
  getUpgrade: vi.fn(),
  refresh: vi.fn(),
}))

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k, p) => (p ? `${k}:${p.count}` : k),
    tc: (k) => k,
    __t: (k) => k,
  }),
}))
vi.mock('@/modules/asset-management/api/discovery-agents-api', () => ({
  getDiscoveryAgentsApi: (...a) => mocks.getAgents(...a),
  getUpgradeAgentApi: (...a) => mocks.getUpgrade(...a),
}))
vi.mock('@/components/data-picker/credential-profile-picker.vue', () => ({
  default: { name: 'CredentialProfilePicker', template: '<div />' },
}))
vi.mock('@/components/computer-selection-component/computer-selection-component.vue', () => ({
  default: { name: 'ComputerSelectionComponent', template: '<div />' },
}))
vi.mock('@/data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn((field, op, val, type, source) => ({
    field,
    op,
    val,
    type,
    source,
  })),
}))
vi.mock('@/utils/table', () => ({ calculateTableHeight: vi.fn((n) => n * 10) }))
vi.mock('@/constants', () => ({ default: { AGENT: 'agent' } }))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import AgentActionsForm from '../agent-actions-form.vue'

const ComputerSelection = {
  name: 'ComputerSelectionComponent',
  props: ['modelValue', 'fetchFn', 'fetchSelectedItemFn'],
  emits: ['change'],
  setup: () => ({ refresh: mocks.refresh }),
  template: '<div class="computer-selection" />',
}
// Renders the default slot and the label slot so conditional form items are inspectable.
const FormItem = {
  name: 'FlotoFormItem',
  props: ['label', 'rules', 'modelValue', 'id'],
  setup(_, { slots }) {
    return () => h('div', { class: 'form-item' }, [slots.label?.(), slots.default?.()])
  },
}
const ConfirmModal = {
  name: 'FlotoConfirmModal',
  props: ['open'],
  emits: ['cancel', 'confirm'],
  setup(_, { slots }) {
    return () => h('div', { class: 'confirm' }, slots.message?.())
  },
}
const Checkbox = {
  name: 'MCheckbox',
  props: ['checked', 'id'],
  emits: ['change'],
  template: '<input type="checkbox" @change="$emit(\'change\', !checked)" />',
}
const Picker = {
  name: 'FlotoDropdownPicker',
  props: ['modelValue', 'options', 'disabled', 'id'],
  template: '<div />',
}

const baseForm = () => ({
  displayName: 'Nightly',
  description: '',
  agentActionType: 'upgrade_agent',
  configId: undefined,
  installAfterTime: 1,
  expireTime: 2,
  notifiedTechnicians: [],
  notifyEmails: [],
  endPointIds: [],
})

let wrapper
const mountForm = async (overrides = {}) => {
  const formData = reactive({ ...baseForm(), ...overrides })
  wrapper = shallowMountWithPlugins(AgentActionsForm, {
    props: { formData, resetForm: vi.fn() },
    global: {
      stubs: {
        ComputerSelectionComponent: ComputerSelection,
        FlotoFormItem: FormItem,
        FlotoConfirmModal: ConfirmModal,
        MCheckbox: Checkbox,
        FlotoDropdownPicker: Picker,
      },
    },
  })
  await flushPromises()
  return { formData, state: wrapper.vm.$.setupState }
}
const items = () => wrapper.findAllComponents({ name: 'FlotoFormItem' })
const itemById = (id) => items().find((i) => i.props('id') === id)
const picker = () => wrapper.findComponent({ name: 'ComputerSelectionComponent' })
const modal = () => wrapper.findComponent({ name: 'FlotoConfirmModal' })

beforeEach(() => {
  vi.clearAllMocks()
  mocks.getAgents.mockResolvedValue({ items: [], total: 0 })
  mocks.getUpgrade.mockResolvedValue({ items: [], total: 0 })
})

describe('AgentActionsForm validation rules', () => {
  it.each([
    ['action-name-input', 'required|short_text'],
    ['description-input', 'description'],
  ])('%s is validated with %s', async (id, rules) => {
    await mountForm()
    expect(itemById(id).props('rules')).toBe(rules)
  })

  it('requires an action type', async () => {
    await mountForm()
    expect(
      items()
        .find((i) => i.props('label') === 'action_type')
        .props('rules')
    ).toBe('required')
  })

  it.each([
    ['upgrade_agent', false],
    ['system_reboot', false],
    ['update_credential_profile', true],
  ])(
    'type %s -> credential profile item present: %s (required when shown)',
    async (type, shown) => {
      await mountForm({ agentActionType: type })
      const item = itemById('credential-profile-picker')
      expect(Boolean(item)).toBe(shown)
      if (shown) expect(item.props('rules')).toBe('required')
    }
  )

  it('requires the power action options only for Reboot and Shutdown', async () => {
    await mountForm({ agentActionType: 'system_shutdown' })
    const rules = Object.fromEntries(
      items()
        .filter((i) => i.props('id') || i.props('label'))
        .map((i) => [i.props('id') || i.props('label'), i.props('rules')])
    )
    expect(rules['shutdown-mode-picker']).toBe('required')
    expect(rules['allowed-postpone-intervals']).toBe('required|unique_intervals')
    expect(rules['notification-message-input']).toBe('required')
    expect(rules.start_reminders_before_action_task).toBe('required')
    expect(rules.notify_users_every).toBe('required')
  })
})

describe('AgentActionsForm conditional sections', () => {
  it.each([
    ['upgrade_agent', undefined, false],
    ['update_credential_profile', undefined, false],
    ['system_reboot', undefined, true],
    ['system_shutdown', undefined, true],
  ])('type %s shows the power options: %s', async (type, _c, shown) => {
    await mountForm({ agentActionType: type })
    expect(Boolean(itemById('shutdown-mode-picker'))).toBe(shown)
  })

  it.each([
    ['upgrade_agent', undefined, true],
    ['system_reboot', undefined, true],
    ['system_shutdown', undefined, true],
    ['update_credential_profile', undefined, false],
    ['update_credential_profile', 12, true],
  ])('type %s configId %s shows the agent picker: %s', async (type, configId, shown) => {
    await mountForm({ agentActionType: type, configId })
    expect(picker().exists()).toBe(shown)
  })

  it.each([
    ['do_not_disturb', 'shutdown_mode_do_not_disturb_hint'],
    ['allow_skip_or_postpone', 'shutdown_mode_allow_skip_or_postpone_hint'],
    ['force', 'shutdown_mode_force_hint'],
  ])('shows the %s hint', async (mode, hint) => {
    const { state } = await mountForm({ agentActionType: 'system_reboot', shutdownMode: mode })
    expect(state.shutdownModeHint).toBe(hint)
  })

  it('has no hint without a mode', async () => {
    const { state } = await mountForm({ agentActionType: 'upgrade_agent' })
    expect(state.shutdownModeHint).toBe('')
  })

  it.each([
    ['allow_skip_or_postpone', true],
    ['do_not_disturb', false],
    ['force', false],
  ])('mode %s shows skip/postpone settings: %s', async (mode, shown) => {
    await mountForm({ agentActionType: 'system_reboot', shutdownMode: mode })
    expect(wrapper.findAllComponents({ name: 'MCheckbox' }).length > 0).toBe(shown)
    expect(Boolean(itemById('notification-message-input'))).toBe(shown)
  })

  it.each([
    [true, true, false, true],
    [true, false, false, false],
    [false, true, false, true],
    [false, false, true, false],
  ])('skip=%s postpone=%s -> alert:%s intervals:%s', async (skip, postpone, alert, intervals) => {
    await mountForm({
      agentActionType: 'system_reboot',
      allowSkip: skip,
      allowUserToPostpone: postpone,
    })
    expect(wrapper.findComponent({ name: 'MAlert' }).exists()).toBe(alert)
    expect(Boolean(itemById('allowed-postpone-intervals'))).toBe(intervals)
  })

  it('disables the postpone count while postponing is off', async () => {
    await mountForm({ agentActionType: 'system_reboot', allowUserToPostpone: false })
    const count = wrapper
      .findAllComponents({ name: 'FlotoDropdownPicker' })
      .find((p) => p.props('id') === 'max-postpone-count-picker')
    expect(count.props('disabled')).toBe(true)
  })

  it('writes checkbox changes back to the form', async () => {
    const { formData } = await mountForm({ agentActionType: 'system_reboot' })
    const [skip, postpone] = wrapper.findAllComponents({ name: 'MCheckbox' })
    skip.vm.$emit('change', false)
    postpone.vm.$emit('change', false)
    expect(formData.allowSkip).toBe(false)
    expect(formData.allowUserToPostpone).toBe(false)
  })

  it('writes technician selections back to the form', async () => {
    const { formData } = await mountForm()
    wrapper.findComponent({ name: 'FlotoTechnicianPicker' }).vm.$emit('update:model-value', [3, 4])
    expect(formData.notifiedTechnicians).toEqual([3, 4])
  })

  it('sizes the agent table from the selection', async () => {
    const { state } = await mountForm({ endPointIds: [1, 2, 3] })
    expect(state.computerTableHeight).toBe(30 + 100)
  })

  it('treats a missing selection as empty when sizing', async () => {
    const { state } = await mountForm({ endPointIds: undefined })
    expect(state.computerTableHeight).toBe(100)
  })
})

describe('AgentActionsForm power action defaults', () => {
  it.each([
    ['maxPostponeCount', 0, 3],
    ['reminderBeforeMinutes', 0, 15],
    ['notifyEveryMinutes', 0, 5],
  ])('replaces a server-sent %s of %s with %s', async (key, sent, expected) => {
    const { formData } = await mountForm({ agentActionType: 'system_reboot', [key]: sent })
    expect(formData[key]).toBe(expected)
  })

  it('fills the default message when the saved one is blank', async () => {
    const { formData } = await mountForm({
      agentActionType: 'system_reboot',
      notificationMessage: '',
    })
    expect(formData.notificationMessage).toBe('power_action_default_notification_message')
  })

  it('keeps an authored message and existing interval guids', async () => {
    const { formData } = await mountForm({
      agentActionType: 'system_reboot',
      notificationMessage: 'Save your work',
      timeFrameSet: [
        { time: 1, unit: 'hours', guid: 'keep-me' },
        { time: 2, unit: 'hours' },
      ],
    })
    expect(formData.notificationMessage).toBe('Save your work')
    expect(formData.timeFrameSet[0].guid).toBe('keep-me')
    expect(formData.timeFrameSet[1].guid).toBeTruthy()
  })

  it('applies the defaults when the user switches to a power action', async () => {
    const { formData } = await mountForm({ agentActionType: 'upgrade_agent' })
    expect(formData.shutdownMode).toBeUndefined()
    formData.agentActionType = 'system_shutdown'
    await nextTick()
    expect(formData.shutdownMode).toBe('allow_skip_or_postpone')
  })

  it.each([
    [15, [5, 10, 15]],
    [30, [5, 10, 15, 30]],
    [5, [5]],
    [undefined, [5, 10, 15]],
  ])('reminder %s offers notify-every %j', async (reminder, keys) => {
    const { state, formData } = await mountForm({ agentActionType: 'upgrade_agent' })
    formData.reminderBeforeMinutes = reminder
    await nextTick()
    expect(state.notifyEveryOptions.map((o) => o.key)).toEqual(keys)
  })

  it('shrinks notify-every when the reminder window gets shorter than it', async () => {
    const { formData } = await mountForm({
      agentActionType: 'system_reboot',
      reminderBeforeMinutes: 30,
      notifyEveryMinutes: 30,
    })
    formData.reminderBeforeMinutes = 5
    await nextTick()
    expect(formData.notifyEveryMinutes).toBe(5)
  })

  it('leaves notify-every alone when it still fits the reminder window', async () => {
    const { formData } = await mountForm({
      agentActionType: 'system_reboot',
      reminderBeforeMinutes: 30,
      notifyEveryMinutes: 5,
    })
    formData.reminderBeforeMinutes = 15
    await nextTick()
    expect(formData.notifyEveryMinutes).toBe(5)
  })
})

describe('AgentActionsForm agent fetch payloads', () => {
  const excluded = { excludedIds: [9, 8] }

  it('upgrade: queries the upgrade API with the excluded ids appended', async () => {
    const { state } = await mountForm()
    await state.agentPicker.fetchFn(excluded, { quals: [{ field: 'name' }] }, 25, 50)
    expect(mocks.getUpgrade).toHaveBeenCalledWith(
      {
        quals: [
          { field: 'name' },
          { field: 'id', op: 'not_in', val: [9, 8], type: 'long', source: 'db' },
        ],
      },
      25,
      50,
      { excludeArchivedAgent: true }
    )
  })

  it.each([
    ['no excluded ids', {}],
    ['falsy excluded ids', { excludedIds: null }],
  ])('upgrade: adds no exclusion for %s', async (_n, filters) => {
    const { state } = await mountForm()
    await state.agentPicker.fetchFn(filters, undefined, 10, 0)
    expect(mocks.getUpgrade.mock.calls[0][0]).toEqual({ quals: [] })
  })

  it('upgrade: starts a qualification list when the criteria carry none', async () => {
    const { state } = await mountForm()
    await state.agentPicker.fetchFn(excluded, { quals: null }, 10, 0)
    expect(mocks.getUpgrade.mock.calls[0][0].quals).toEqual([
      { field: 'id', op: 'not_in', val: [9, 8], type: 'long', source: 'db' },
    ])
  })

  it('upgrade: resolves already-selected agents by id', async () => {
    const { state } = await mountForm()
    mocks.getUpgrade.mockResolvedValue({ items: [{ id: 1 }], total: 1 })
    const page = await state.agentPicker.fetchSelectedItemFn({ ids: [1, 2] }, undefined, 5, 0)
    expect(mocks.getUpgrade).toHaveBeenCalledWith(
      { quals: [{ field: 'id', op: 'in', val: [1, 2], type: 'long', source: 'db' }] },
      5,
      0,
      { excludeArchivedAgent: true }
    )
    expect(page.items).toEqual([{ id: 1 }])
  })

  it('upgrade: bulk-adding looks the ids up (capped at 1000) and tolerates none', async () => {
    const { state } = await mountForm()
    await state.agentPicker.onChange([4])
    expect(mocks.getUpgrade).toHaveBeenLastCalledWith(
      { quals: [{ field: 'id', op: 'in', val: [4], type: 'long', source: 'db' }] },
      1000,
      0,
      { excludeArchivedAgent: true }
    )
    await state.agentPicker.onChange(undefined)
    expect(mocks.getUpgrade.mock.calls.at(-1)[0].quals[0].val).toEqual([])
  })

  it('power action: restricts to Windows and keeps the exclusions', async () => {
    const { state } = await mountForm({ agentActionType: 'system_reboot' })
    await state.agentPicker.fetchFn(excluded, { quals: [] }, 10, 0)
    expect(mocks.getAgents).toHaveBeenCalledWith(
      {
        quals: [
          { field: 'id', op: 'not_in', val: [9, 8], type: 'long', source: 'db' },
          { field: 'platform', op: 'in', val: ['windows'], type: 'listEnum', source: 'db' },
        ],
      },
      {},
      10,
      0,
      { excludeArchivedAgent: true }
    )
  })

  it('power action: starts the qualification list with Windows when the criteria have none', async () => {
    const { state } = await mountForm({ agentActionType: 'system_shutdown' })
    await state.agentPicker.fetchFn({}, { quals: null }, 10, 0)
    expect(mocks.getAgents.mock.calls[0][0].quals).toEqual([
      { field: 'platform', op: 'in', val: ['windows'], type: 'listEnum', source: 'db' },
    ])
  })

  it('power action: selected agents and bulk adds use the general agent API', async () => {
    const { state } = await mountForm({ agentActionType: 'system_reboot' })
    await state.agentPicker.fetchSelectedItemFn({ ids: [3] }, { quals: [] }, 5, 0)
    expect(mocks.getAgents.mock.calls[0][0].quals).toEqual([
      { field: 'id', op: 'in', val: [3], type: 'long', source: 'db' },
    ])
    await state.agentPicker.onChange(null)
    expect(mocks.getAgents.mock.calls[1][0].quals[0].val).toEqual([])
    expect(mocks.getAgents.mock.calls[1].slice(1)).toEqual([
      {},
      1000,
      0,
      { excludeArchivedAgent: true },
    ])
  })

  describe('credential profile', () => {
    const mountCred = (extra = {}) =>
      mountForm({ agentActionType: 'update_credential_profile', configId: 12, ...extra })

    it('excludes agents already on the profile and mobile platforms', async () => {
      const { state } = await mountCred()
      await state.agentPicker.fetchFn({}, { quals: [] }, 10, 0)
      expect(mocks.getAgents.mock.calls[0][0].quals).toEqual([
        { field: 'credentialProfileId', op: 'not_equal', val: 12, type: 'long', source: 'db' },
        {
          field: 'platform',
          op: 'not_in',
          val: ['ios', 'android'],
          type: 'listEnum',
          source: 'db',
        },
      ])
    })

    it('adds id and exclusion filters when given', async () => {
      const { state } = await mountCred()
      await state.agentPicker.fetchFn({ ids: [1], excludedIds: [2] }, { quals: [] }, 10, 0)
      const fields = mocks.getAgents.mock.calls[0][0].quals.map((q) => `${q.field}:${q.op}`)
      expect(fields).toEqual([
        'id:not_in',
        'id:in',
        'credentialProfileId:not_equal',
        'platform:not_in',
      ])
    })

    it('ignores an empty ids filter and starts a list when criteria have none', async () => {
      const { state } = await mountCred()
      await state.agentPicker.fetchFn({ ids: [] }, { quals: null }, 10, 0)
      expect(mocks.getAgents.mock.calls[0][0].quals.map((q) => q.field)).toEqual([
        'credentialProfileId',
        'platform',
      ])
    })

    it('does not filter by profile before one is chosen', async () => {
      const { state } = await mountForm({ agentActionType: 'update_credential_profile' })
      await state.agentPicker.fetchFn({}, undefined, 10, 0)
      expect(mocks.getAgents.mock.calls[0][0].quals.map((q) => q.field)).toEqual(['platform'])
    })

    it('looks selected agents up by id and bulk adds through the general API', async () => {
      const { state } = await mountCred()
      mocks.getAgents.mockResolvedValue({ items: [{ id: 5 }], total: 1 })
      const page = await state.agentPicker.fetchSelectedItemFn({ ids: [5] }, { quals: null }, 5, 0)
      expect(page.items).toEqual([{ id: 5 }])
      expect(mocks.getAgents.mock.calls[0][0].quals).toEqual([
        { field: 'id', op: 'in', val: [5], type: 'long', source: 'db' },
      ])
    })
  })
})

describe('AgentActionsForm changing task type or profile', () => {
  it.each([
    ['upgrade_agent', 'update_credential_profile', 'changing_action_type_to_credential_profile'],
    ['update_credential_profile', 'upgrade_agent', 'changing_action_type_to_agent_upgrade'],
    ['upgrade_agent', 'system_reboot', 'changing_task_type_will_clear_agents'],
    ['system_reboot', 'update_credential_profile', 'changing_task_type_will_clear_agents'],
  ])('%s -> %s asks "%s" when agents are selected', async (from, to, message) => {
    const { formData } = await mountForm({ agentActionType: from, endPointIds: [1] })
    formData.agentActionType = to
    await nextTick()
    expect(modal().props('open')).toBe(true)
    expect(modal().text()).toContain(message)
    expect(formData.endPointIds).toEqual([1])
  })

  it('clears the selection silently and refreshes the picker when none is selected agents', async () => {
    const { formData } = await mountForm({ agentActionType: 'upgrade_agent', endPointIds: [] })
    formData.agentActionType = 'system_reboot'
    await nextTick()
    await nextTick()
    expect(modal().props('open')).toBe(false)
    expect(formData.endPointIds).toEqual([])
    expect(mocks.refresh).toHaveBeenCalled()
  })

  it('treats a non-array selection as nothing selected', async () => {
    const { formData } = await mountForm({ agentActionType: 'upgrade_agent', endPointIds: null })
    formData.agentActionType = 'update_credential_profile'
    await nextTick()
    expect(modal().props('open')).toBe(false)
    expect(formData.endPointIds).toEqual([])
  })

  it('confirming clears the selection, closes the modal and forgets the pending message', async () => {
    const { formData, state } = await mountForm({
      agentActionType: 'upgrade_agent',
      endPointIds: [1],
    })
    formData.agentActionType = 'system_reboot'
    await nextTick()
    modal().vm.$emit('confirm')
    await nextTick()
    expect(modal().props('open')).toBe(false)
    expect(formData.endPointIds).toEqual([])
    expect(formData.agentActionType).toBe('system_reboot')
    expect(state.pendingFieldChangeMessage).toBe('')
  })

  it('cancelling reverts the task type without re-prompting', async () => {
    const { formData } = await mountForm({ agentActionType: 'upgrade_agent', endPointIds: [1] })
    formData.agentActionType = 'update_credential_profile'
    await nextTick()
    modal().vm.$emit('cancel')
    await nextTick()
    await nextTick()
    expect(formData.agentActionType).toBe('upgrade_agent')
    expect(formData.endPointIds).toEqual([1])
    expect(modal().props('open')).toBe(false)
  })

  it('cancelling with nothing pending just closes the modal', async () => {
    const { state } = await mountForm()
    state.showConfirmClearAgentsModal = true
    state.cancelClearAgents()
    expect(state.showConfirmClearAgentsModal).toBe(false)
  })

  it('changing the credential profile with agents selected asks first and cancel restores it', async () => {
    const { formData } = await mountForm({
      agentActionType: 'update_credential_profile',
      configId: 1,
      endPointIds: [7],
    })
    formData.configId = 2
    await nextTick()
    expect(modal().text()).toContain('changing_credential_profile_will_clear_agents')
    modal().vm.$emit('cancel')
    await nextTick()
    expect(formData.configId).toBe(1)
  })

  it('picking a profile for the first time with no agents clears quietly', async () => {
    const { formData } = await mountForm({ agentActionType: 'update_credential_profile' })
    formData.configId = 3
    await nextTick()
    expect(modal().props('open')).toBe(false)
  })

  it('has no message for an unknown field', async () => {
    const { state } = await mountForm()
    expect(state.getConfirmationMessage('other', 1, 2)).toBeUndefined()
  })
})
