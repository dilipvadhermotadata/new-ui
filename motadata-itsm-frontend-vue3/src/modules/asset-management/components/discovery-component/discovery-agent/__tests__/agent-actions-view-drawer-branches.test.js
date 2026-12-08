import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { h, nextTick } from 'vue'
import { flushPromises } from '@vue/test-utils'

const mocks = vi.hoisted(() => ({
  search: vi.fn(),
  exportApi: vi.fn(),
  profiles: vi.fn(),
  attachmentPassword: { value: 'org-pass' },
  resetSearch: vi.fn(),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k, p) => (p ? `${k}(${Object.values(p).join('|')})` : k),
    tc: (k) => `tc:${k}`,
    __t: (k) => `__t:${k}`,
  }),
}))
vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({ attachmentPassword: mocks.attachmentPassword }),
}))
vi.mock('@/modules/asset-management/api/discovery-agents-api', () => ({
  searchAgentActionsInstallationsApi: (...a) => mocks.search(...a),
  exportAgentActionHistoryApi: (...a) => mocks.exportApi(...a),
  getCredentialProfileApi: (...a) => mocks.profiles(...a),
}))
vi.mock('@/data/qualification', () => ({
  buildFlatQualificationStructure: (quals) => ({ flat: quals }),
  buildRelationalQualificationStructure: (field, op, val, type, source) => ({
    field,
    op,
    val,
    type,
    source,
  }),
}))
vi.mock('@/utils/password', () => ({ getEncryptedPassword: (v) => `enc(${v})` }))
vi.mock('@/filters/datetime.js', () => ({ default: (v) => `dt:${v}` }))
vi.mock('@/constants', () => ({
  default: { AGENT_ACTIONS_HISTORY: 'agent_actions_history', AGENT: 'agent' },
}))

import { shallowMountWithPlugins, crudContainerStub, slotStub } from '@/tests/helpers'
import AgentActionsViewDrawer from '../agent-actions-view-drawer.vue'

const Passthrough = (name) => ({
  name,
  render() {
    return h('div', this.$slots.default?.())
  },
})
const Tooltip = {
  name: 'MTooltip',
  render() {
    return h('div', { class: 'tip' }, [this.$slots.trigger?.(), this.$slots.default?.()])
  },
}
const Button = {
  name: 'MButton',
  emits: ['click', 'keydown'],
  template:
    '<button @click="$emit(\'click\')" @keydown="$emit(\'keydown\', $event)"><slot /></button>',
}
const Picker = {
  name: 'FlotoDropdownPicker',
  props: ['options', 'modelValue'],
  emits: ['update:model-value'],
  render() {
    return h('div', { class: 'picker' }, this.$slots.trigger?.())
  },
}
const Export = {
  name: 'ExportButton',
  props: ['downloadFn', 'fileName'],
  template: '<div class="export" />',
}
const SearchBar = {
  name: 'FlotoSearchBar',
  emits: ['change'],
  components: {
    InnerSearch: { methods: { resetSearch: (...a) => mocks.resetSearch(...a) }, template: '<i />' },
  },
  template: '<InnerSearch ref="searchRef" />',
}
const Status = { name: 'AgentActionStatusTag', props: ['status'], template: '<i />' }
const UserDrawer = { name: 'FlotoUserDrawer', props: ['userId'], template: '<i class="user" />' }

const base = {
  id: 1,
  name: 'ACT-1',
  displayName: 'Nightly',
  agentActionType: 'upgrade_agent',
  remoteDeployStage: 'completed',
}

let crud
const mountDrawer = (resource = {}, { items = [], slots } = {}) => {
  crud = crudContainerStub({ items })
  const wrapper = shallowMountWithPlugins(AgentActionsViewDrawer, {
    props: { resource: { ...base, ...resource } },
    slots,
    global: {
      stubs: {
        FlotoCrudContainer: crud.stub,
        FlotoDrawer: slotStub('FlotoDrawer'),
        MRow: Passthrough('MRow'),
        MCol: Passthrough('MCol'),
        MTooltip: Tooltip,
        MButton: Button,
        FlotoDropdownPicker: Picker,
        ExportButton: Export,
        FlotoSearchBar: SearchBar,
        InnerSearch: false,
        AgentActionStatusTag: Status,
        FlotoUserDrawer: UserDrawer,
        ResourceListTitle: {
          name: 'ResourceListTitle',
          props: ['name'],
          template: '<b class="rt">{{ name }}</b>',
        },
        ExecutionStatusCell: {
          name: 'ExecutionStatusCell',
          props: ['status'],
          template: '<i class="es">{{ status }}</i>',
        },
      },
    },
  })
  return { wrapper, state: wrapper.vm.$.setupState }
}
const fact = (wrapper, label) =>
  wrapper
    .findAll('.flex.items-center, .\\!flex.items-center, .flex.items-start')
    .find(
      (row) => row.find('.text-light').exists() && row.find('.text-light').text().startsWith(label)
    )
const factText = (wrapper, label) =>
  fact(wrapper, label)?.find('.font-semibold, .text-light.ml-3')?.text()
let lastWrapper
const wrapper_columns = () =>
  lastWrapper
    .findComponent({ name: 'FlotoCrudContainer' })
    .props('columns')
    .map((c) => c.key)
const mount = (...a) => {
  const r = mountDrawer(...a)
  lastWrapper = r.wrapper
  return r
}
const cell = (wrapper, key) => wrapper.find(`.stub-FlotoCrudContainer [data-slot="${key}"]`)

beforeEach(() => {
  vi.clearAllMocks()
  mocks.search.mockResolvedValue({ items: [], total: 0 })
  mocks.exportApi.mockResolvedValue({ ok: true })
  mocks.profiles.mockResolvedValue({ items: [] })
  mocks.attachmentPassword.value = 'org-pass'
})
afterEach(() => vi.useRealTimers())

describe('AgentActionsViewDrawer summary', () => {
  it('shows the populated summary', () => {
    const { wrapper } = mount({
      totalInstallations: 7,
      totalSuccessfulAgentTasks: 5,
      totalFailedAgentTasks: 2,
      installAfterTime: 11,
      expireTime: 22,
      createdById: 4,
      remoteDeployStage: 'in_progress',
    })
    expect(factText(wrapper, 'tc:action_type')).toBe('__t:upgrade_agent')
    expect(factText(wrapper, 'tc:total_installations')).toBe('7')
    expect(factText(wrapper, 'tc:start_date')).toBe('dt:11')
    expect(factText(wrapper, 'tc:end_date')).toBe('dt:22')
    expect(wrapper.findComponent({ name: 'AgentActionStatusTag' }).props('status')).toBe(
      'in_progress'
    )
    const counts = fact(wrapper, 'tc:success')
    expect(counts.find('.text-success').text()).toBe('5')
    expect(counts.find('.text-secondary-red').text()).toBe('2')
  })

  it.each(['draft', 'ready_to_deploy', 'cancelled'])(
    'stage %s has not run, so totals read a placeholder',
    (stage) => {
      const { wrapper } = mount({ remoteDeployStage: stage, totalInstallations: 9 })
      expect(factText(wrapper, 'tc:total_installations')).toBe('---')
      expect(fact(wrapper, 'tc:success').text()).toContain('---')
    }
  )

  it('shows zero failures in a neutral colour once the task ran', () => {
    const { wrapper } = mount({})
    const counts = fact(wrapper, 'tc:success')
    expect(counts.find('.text-success').text()).toBe('0')
    expect(counts.find('.text-neutral').text()).toBe('0')
    expect(counts.find('.text-secondary-red').exists()).toBe(false)
  })

  it.each(['start_date', 'end_date'])('shows a placeholder for a missing %s', (label) => {
    const { wrapper } = mount({})
    expect(factText(wrapper, `tc:${label}`)).toBe('---')
  })

  it('falls back to a placeholder for an action type with no label', () => {
    const { wrapper } = mount({ agentActionType: undefined })
    expect(factText(wrapper, 'tc:action_type')).toContain('__t:undefined')
  })

  it.each([
    [
      'technicians and emails',
      { notifiedTechnicians: [1, 2], notifyEmails: ['a@x.io', 'b@x.io'] },
      2,
      'a@x.io, b@x.io',
    ],
    ['technicians only', { notifiedTechnicians: [1] }, 1, null],
    ['emails only', { notifyEmails: ['a@x.io'] }, 0, 'a@x.io'],
  ])('lists notify-to for %s', (_n, extra, users, emails) => {
    const { wrapper } = mount(extra)
    const row = fact(wrapper, 'tc:notify_to')
    expect(row.findAll('.user')).toHaveLength(users)
    if (emails) expect(row.text()).toContain(emails)
  })

  it('shows a placeholder when nobody is notified', () => {
    const { wrapper } = mount({})
    expect(factText(wrapper, 'tc:notify_to')).toBe('---')
  })

  it('truncates the description with an ellipsis and keeps the full text in the tooltip', () => {
    const description = 'x'.repeat(250)
    const { wrapper } = mount({ description })
    const row = fact(wrapper, 'tc:description')
    expect(row.find('.text-neutral').text()).toBe('x'.repeat(200) + '...')
    expect(row.find('.tip').text()).toContain(description)
  })

  it('shows a placeholder without a description', () => {
    const { wrapper } = mount({})
    expect(fact(wrapper, 'tc:description').text()).toContain('---')
  })

  it('titles the drawer with the action id and name', () => {
    const { wrapper } = mount({})
    const title = wrapper.findComponent({ name: 'ResourceListTitle' })
    expect(title.props('name')).toBe('ACT-1')
  })
})

describe('AgentActionsViewDrawer credential profile', () => {
  it('only shows the profile row for credential-profile updates', () => {
    expect(fact(mount({}).wrapper, 'tc:agent_credential_profile')).toBeUndefined()
    const { wrapper } = mount({ agentActionType: 'update_credential_profile' })
    expect(factText(wrapper, 'tc:agent_credential_profile')).toBe('---')
  })

  it('loads the configured profile name when the drawer opens', async () => {
    vi.useFakeTimers()
    mocks.profiles.mockResolvedValue({ items: [{ id: 9, name: 'Domain Admin' }] })
    const { wrapper } = mount({ agentActionType: 'update_credential_profile', configId: 9 })
    wrapper.vm.$.setupState.triggerAction()
    vi.advanceTimersByTime(400)
    vi.useRealTimers()
    await flushPromises()
    expect(mocks.profiles).toHaveBeenCalledWith({ ids: [9] }, 'agent')
    expect(factText(wrapper, 'tc:agent_credential_profile')).toBe('Domain Admin')
  })

  it('does not look a profile up when none is configured', async () => {
    const { state } = mount({})
    state.showDrawer = true
    await nextTick()
    expect(mocks.profiles).not.toHaveBeenCalled()
  })

  it('does not refetch an already loaded profile on reopen', async () => {
    mocks.profiles.mockResolvedValue({ items: [{ id: 9, name: 'A' }] })
    const { state } = mount({ configId: 9 })
    state.showDrawer = true
    await flushPromises()
    state.showDrawer = false
    await nextTick()
    state.showDrawer = true
    await flushPromises()
    expect(mocks.profiles).toHaveBeenCalledTimes(1)
  })

  it.each([
    [undefined, [], '---'],
    [9, [], '---'],
    [9, [{ id: 8, name: 'x' }], '---'],
    ['9', [{ id: 9, name: 'Named' }], 'Named'],
    [9, [{ id: 9, text: 'Texted' }], 'Texted'],
    [9, [{ id: 9 }], '---'],
  ])('resolves id %s against %j as %s', async (id, items, expected) => {
    mocks.profiles.mockResolvedValue({ items })
    const { state } = mount({ configId: 77 })
    state.showDrawer = true
    await flushPromises()
    expect(state.getCredentialProfileName(id)).toBe(expected)
  })
})

describe('AgentActionsViewDrawer power action configuration', () => {
  const power = { agentActionType: 'system_reboot' }
  const config = (wrapper) => wrapper.find('#power-action-configuration')

  it.each([
    ['upgrade_agent', false],
    ['update_credential_profile', false],
    ['system_reboot', true],
    ['system_shutdown', true],
  ])('type %s shows the configuration panel: %s', (type, shown) => {
    expect(config(mount({ agentActionType: type }).wrapper).exists()).toBe(shown)
  })

  it.each([
    ['do_not_disturb', 'do_not_disturb_if_user_logged_in'],
    ['allow_skip_or_postpone', 'allow_user_to_skip_postpone_operation'],
    ['force', 'force_shutdown_reboot'],
  ])('labels mode %s', (mode, label) => {
    const { wrapper } = mount({ ...power, shutdownMode: mode })
    expect(factText(wrapper, 'shutdown_mode')).toBe(label)
  })

  it('shows a placeholder without a mode', () => {
    expect(factText(mount(power).wrapper, 'shutdown_mode')).toBe('---')
  })

  it.each(['do_not_disturb', 'force'])(
    'mode %s tells that nothing is shown to the user',
    (mode) => {
      const { wrapper } = mount({ ...power, shutdownMode: mode })
      expect(factText(wrapper, 'notification')).toBe('power_action_nothing_shown_to_user')
      expect(wrapper.find('#skip-allowed-value').exists()).toBe(false)
    }
  )

  describe('skip or postpone', () => {
    const skip = {
      ...power,
      shutdownMode: 'allow_skip_or_postpone',
      allowSkip: true,
      allowUserToPostpone: true,
      maxPostponeCount: 3,
      timeFrameSet: [
        { time: 3, unit: 'minutes' },
        { time: 2, unit: 'hours' },
        { time: 1, unit: 'days' },
        { time: 5, unit: 'weeks' },
      ],
      notificationMessage: 'Save your work',
      reminderBeforeMinutes: 15,
      notifyEveryMinutes: 5,
    }

    it('shows the full policy', () => {
      const { wrapper } = mount(skip)
      expect(wrapper.find('#skip-allowed-value').text()).toBe('yes')
      expect(factText(wrapper, 'allowed_postpone_intervals')).toBe(
        'minutes_count(3), hours_count(2), count_days(1), minutes_count(5)'
      )
      expect(wrapper.find('#postpone-allowed-value').text()).toBe('count_times(3)')
      expect(factText(wrapper, 'description')).toBe('Save your work')
      expect(wrapper.find('#reminder-and-frequency-value').text()).toBe(
        'reminder_lead_every_frequency(minutes_count(15)|minutes_count(5))'
      )
      expect(wrapper.find('#notification-message').exists()).toBe(false)
    })

    it('reads skip and postpone as off', () => {
      const { wrapper } = mount({ ...skip, allowSkip: false, allowUserToPostpone: false })
      expect(wrapper.find('#skip-allowed-value').text()).toBe('no')
      expect(wrapper.find('#postpone-allowed-value').text()).toBe('no')
      expect(factText(wrapper, 'allowed_postpone_intervals')).toBe('---')
    })

    it('has no intervals text when none are saved', () => {
      const { wrapper } = mount({ ...skip, timeFrameSet: undefined })
      expect(factText(wrapper, 'allowed_postpone_intervals')).toBe('')
    })

    it('shows a placeholder when there is no message', () => {
      const { wrapper } = mount({ ...skip, notificationMessage: '' })
      expect(factText(wrapper, 'description')).toBe('---')
    })

    it.each([
      [{ reminderBeforeMinutes: 0 }, '---'],
      [{ reminderBeforeMinutes: 30, notifyEveryMinutes: 0 }, 'minutes_count(30)'],
    ])('reminder %j reads %s', (extra, text) => {
      const { wrapper } = mount({ ...skip, ...extra })
      expect(wrapper.find('#reminder-and-frequency-value').text()).toBe(text)
    })
  })
})

describe('AgentActionsViewDrawer columns and rows', () => {
  it.each([
    [
      'upgrade_agent',
      [
        'name',
        'agentName',
        'hostName',
        'ipAddress',
        'osName',
        'oldVersion',
        'upgradedVersion',
        'lastStateChangeTime',
        'executionStatus',
        'result',
      ],
    ],
    [
      'update_credential_profile',
      [
        'name',
        'agentName',
        'hostName',
        'ipAddress',
        'osName',
        'previousCredentialProfile',
        'lastStateChangeTime',
        'executionStatus',
        'result',
      ],
    ],
    [
      'system_reboot',
      [
        'agentName',
        'hostName',
        'ipAddress',
        'osName',
        'lastStateChangeTime',
        'executionStatus',
        'remark',
      ],
    ],
    [
      'system_shutdown',
      [
        'agentName',
        'hostName',
        'ipAddress',
        'osName',
        'lastStateChangeTime',
        'executionStatus',
        'remark',
      ],
    ],
  ])('%s history table columns', (type, keys) => {
    mount({ agentActionType: type })
    expect(wrapper_columns()).toEqual(keys)
  })

  it('renders every populated upgrade row cell', () => {
    const { wrapper } = mount(
      {},
      {
        items: [
          {
            id: 1,
            name: 'T-1',
            hostName: 'h1',
            ipAddress: '10.0.0.2',
            osName: 'Win',
            oldVersion: '8.7',
            upgradedVersion: '8.8',
            executionStatus: 'successful',
            lastStateChangeTime: 5,
            result: 'Upgraded',
          },
        ],
      }
    )
    expect(cell(wrapper, 'name').find('.rt').text()).toBe('T-1')
    expect(cell(wrapper, 'hostName').text()).toBe('h1')
    expect(cell(wrapper, 'ipAddress').text()).toBe('10.0.0.2')
    expect(cell(wrapper, 'osName').text()).toBe('Win')
    expect(cell(wrapper, 'oldVersion').text()).toBe('8.7')
    expect(cell(wrapper, 'upgradedVersion').text()).toBe('8.8')
    expect(cell(wrapper, 'executionStatus').find('.es').text()).toBe('successful')
    expect(cell(wrapper, 'lastStateChangeTime').text()).toBe('dt:5')
    expect(cell(wrapper, 'result').text()).toBe('Upgraded')
  })

  it.each([
    'name',
    'hostName',
    'ipAddress',
    'osName',
    'oldVersion',
    'upgradedVersion',
    'lastStateChangeTime',
    'result',
  ])('shows a placeholder in the %s cell when empty', (key) => {
    const { wrapper } = mount({}, { items: [{ id: 1 }] })
    expect(cell(wrapper, key).text()).toBe('---')
  })

  it.each([
    ['Pending reboot\nstack trace line', 'Pending reboot'],
    ['Single line', 'Single line'],
    ['', '---'],
    [undefined, '---'],
  ])('remark of result %j is %s', (result, text) => {
    const { wrapper } = mount({ agentActionType: 'system_reboot' }, { items: [{ id: 1, result }] })
    expect(cell(wrapper, 'remark').text()).toBe(text)
  })

  it('names the previous credential profile on each row', async () => {
    mocks.profiles.mockResolvedValue({ items: [{ id: 2, name: 'Old' }] })
    const { wrapper, state } = mount(
      { agentActionType: 'update_credential_profile', configId: 2 },
      { items: [{ id: 1, previousCredentialProfile: 2 }] }
    )
    state.showDrawer = true
    await flushPromises()
    expect(cell(wrapper, 'previousCredentialProfile').text()).toBe('Old')
  })
})

describe('AgentActionsViewDrawer history query', () => {
  it('queries without a qualification when nothing is filtered', async () => {
    const { state } = mount({})
    await state.getAgentActions(25, 50)
    expect(mocks.search).toHaveBeenCalledWith(1, {}, 25, 50)
  })

  it('combines the status filter with the search criteria', async () => {
    const { wrapper, state } = mount({})
    const search = { field: 'hostName', op: 'contains', val: 'a' }
    wrapper.findComponent({ name: 'FlotoSearchBar' }).vm.$emit('change', { quals: [null, search] })
    state.handleFilterChange('failed', crud.spies.refreshList)
    await state.getAgentActions(10, 0)
    expect(mocks.search).toHaveBeenCalledWith(
      1,
      {
        flat: [
          { field: 'executionStatus', op: 'in', val: 'failed', type: 'enum', source: 'db' },
          search,
        ],
      },
      10,
      0
    )
  })

  it('tolerates search criteria without quals', async () => {
    const { wrapper, state } = mount({})
    wrapper.findComponent({ name: 'FlotoSearchBar' }).vm.$emit('change', {})
    await state.getAgentActions(10, 0)
    expect(mocks.search.mock.calls[0][1]).toEqual({})
  })

  it('fetches only the credential profiles not loaded yet from a page of rows', async () => {
    mocks.profiles.mockResolvedValue({ items: [{ id: 1, name: 'A' }] })
    const { state } = mount({})
    mocks.search.mockResolvedValue({
      items: [
        { previousCredentialProfile: 1, updateCredentialProfile: 2 },
        { previousCredentialProfile: 1 },
        {},
      ],
    })
    await state.getAgentActions(10, 0)
    await flushPromises()
    expect(mocks.profiles).toHaveBeenCalledWith({ ids: [1, 2] }, 'agent')
    mocks.search.mockResolvedValue({
      items: [{ previousCredentialProfile: 1, updateCredentialProfile: 3 }],
    })
    await state.getAgentActions(10, 0)
    expect(mocks.profiles).toHaveBeenLastCalledWith({ ids: [3] }, 'agent')
  })

  it('does not call the profile api when no row references a profile', async () => {
    const { state } = mount({})
    mocks.search.mockResolvedValue({ items: [{}] })
    await state.getAgentActions(10, 0)
    expect(mocks.profiles).not.toHaveBeenCalled()
  })

  it.each([
    ['failed', 'failed'],
    ['all', undefined],
  ])('picking %s sets the filter to %s and reloads', (key, expected) => {
    const { state } = mount({})
    const refresh = vi.fn()
    state.handleFilterChange(key, refresh)
    expect(state.filterType).toBe(expected)
    expect(refresh).toHaveBeenCalled()
  })

  it('offers All plus each agent status in the filter', () => {
    const { wrapper } = mount({})
    const keys = wrapper
      .findComponent({ name: 'FlotoDropdownPicker' })
      .props('options')
      .map((o) => o.key)
    expect(keys).toEqual([
      'all',
      'awaiting_endpoint_delivery',
      'queued_on_endpoint',
      'installing',
      'successful',
      'failed',
      'cancelled',
    ])
  })

  it('shows the active filter on the trigger button', async () => {
    const { wrapper, state } = mount({})
    expect(wrapper.find('#all-btn, button.pr-0').text()).toContain('all')
    state.filterType = 'failed'
    await nextTick()
    expect(wrapper.findAll('button').some((b) => b.text().includes('failed'))).toBe(true)
  })

  it('reloads from the refresh button', async () => {
    const { wrapper } = mount({})
    await wrapper
      .find(
        '[data-slot="add-controls"] button:nth-of-type(2), [data-slot="add-controls"] .tip button'
      )
      .trigger('click')
    expect(crud.spies.refreshList).toHaveBeenCalled()
  })
})

describe('AgentActionsViewDrawer keyboard and hide', () => {
  it('space on the filter trigger clicks it', () => {
    const { state } = mount({})
    const click = vi.fn()
    state.buttonRef = { click }
    const evt = new KeyboardEvent('keydown', { key: ' ', cancelable: true })
    state.handleKeyDown(evt)
    expect(click).toHaveBeenCalled()
    expect(evt.defaultPrevented).toBe(true)
  })

  it.each([
    ['another key', new KeyboardEvent('keydown', { key: 'a' })],
    ['a non-keyboard event', { key: ' ' }],
  ])('ignores %s', (_n, evt) => {
    const { state } = mount({})
    const click = vi.fn()
    state.buttonRef = { click }
    state.handleKeyDown(evt)
    expect(click).not.toHaveBeenCalled()
  })

  it('space without a rendered trigger does not throw', () => {
    const { state } = mount({})
    state.buttonRef = null
    expect(() => state.handleKeyDown(new KeyboardEvent('keydown', { key: ' ' }))).not.toThrow()
  })

  it('hiding resets the search, the filter and the search box', async () => {
    const { state } = mount({})
    state.showDrawer = true
    state.filterType = 'failed'
    state.searchCriterias = { quals: [{ a: 1 }], type: 'x' }
    state.hideDrawer()
    await nextTick()
    expect(state.showDrawer).toBe(false)
    expect(state.filterType).toBeUndefined()
    expect(state.searchCriterias).toEqual({ quals: [], type: 'FlatQualificationRest' })
    expect(mocks.resetSearch).toHaveBeenCalledWith(false)
  })

  it.each([
    ['no search bar', null],
    ['no inner search ref', { $refs: {} }],
  ])('hiding with %s does not throw', async (_n, bar) => {
    const { state } = mount({})
    state.searchBarRef = bar
    state.hideDrawer()
    await expect(nextTick()).resolves.toBeUndefined()
  })

  it('opens after the drawer animation delay and emits trigger', async () => {
    vi.useFakeTimers()
    const { wrapper, state } = mount({})
    await wrapper.find('a').trigger('click')
    expect(wrapper.emitted('trigger')).toHaveLength(1)
    vi.advanceTimersByTime(399)
    expect(state.showDrawer).toBe(false)
    vi.advanceTimersByTime(1)
    expect(state.showDrawer).toBe(true)
  })

  it('uses a caller-provided trigger instead of the eye button', () => {
    const { wrapper } = mount({}, { slots: { default: '<span class="mine" />' } })
    expect(wrapper.find('.mine').exists()).toBe(true)
    expect(wrapper.find('.small-icon-button').exists()).toBe(false)
  })

  it('remembers which action the eye button opened', () => {
    const { wrapper, state } = mount({})
    wrapper.findComponent({ name: 'MButton' }).vm.$emit('click')
    expect(state.currentSelectedItemId).toBe(1)
  })
})

describe('AgentActionsViewDrawer export', () => {
  const lastRequest = () => mocks.exportApi.mock.calls.at(-1)[1]

  it('exports the filtered history for an upgrade task', async () => {
    const { state } = mount({ id: 5 })
    state.filterType = 'failed'
    state.searchCriterias = { quals: [{ field: 's' }] }
    const result = await state.handleDownloadAssetDepreciationDetails({
      exportFormat: 'csv',
      enabled: false,
    })
    expect(result).toEqual({ ok: true })
    expect(mocks.exportApi.mock.calls.at(-1)[0]).toBe('remote_agent_actions')
    expect(lastRequest()).toMatchObject({
      model: 'remote_agent_actions',
      exportFormat: 'csv',
      enabled: false,
      attachmentPassword: '',
      type: 'ExportGridDataRest',
    })
    expect(lastRequest().qualification.flat).toEqual([
      { field: 'commandview.refId', op: 'equal', val: 5, type: 'long', source: 'property' },
      { field: 's' },
      { field: 'executionStatus', op: 'in', val: 'failed', type: 'enum', source: 'db' },
    ])
    expect(lastRequest().columns.map((c) => c.propKey)).toEqual([
      'agentTaskId',
      'agentTaskStatus',
      'patchResult',
      'patchAgentId',
      'patchHostName',
      'patchIpAddress',
      'agentTaskOs',
      'oldVersion',
      'upgradedVersion',
      'agentTaskUpdatedDate',
    ])
    expect(lastRequest().columns.map((c) => c.orderNumber)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10])
  })

  it.each([
    ['update_credential_profile', ['previousCredentialProfile', 'updatedCredentialProfile']],
    ['system_reboot', []],
  ])('adds the %s specific columns', async (type, extra) => {
    const { state } = mount({ agentActionType: type })
    await state.handleDownloadAssetDepreciationDetails({ exportFormat: 'excel' })
    const keys = lastRequest().columns.map((c) => c.propKey)
    expect(keys).toEqual(expect.arrayContaining(extra))
    expect(keys).not.toContain('oldVersion')
    expect(keys.at(-1)).toBe('agentTaskUpdatedDate')
  })

  it('leaves the status filter out when none is chosen', async () => {
    const { state } = mount({})
    await state.handleDownloadAssetDepreciationDetails({ exportFormat: 'excel' })
    expect(lastRequest().qualification.flat).toHaveLength(1)
  })

  it.each([
    ['the user-chosen password', { enabled: true, protectedPassword: 'mine' }, 'enc(mine)'],
    ['the organisation password', { enabled: true }, 'enc(org-pass)'],
    ['nothing when protection is off', { enabled: false, protectedPassword: 'mine' }, ''],
  ])('protects the file with %s', async (_n, data, expected) => {
    const { state } = mount({})
    await state.handleDownloadAssetDepreciationDetails({ exportFormat: 'excel', ...data })
    expect(lastRequest().attachmentPassword).toBe(expected)
  })

  it('hands a failed export back to the caller instead of throwing', async () => {
    const err = new Error('nope')
    mocks.exportApi.mockRejectedValue(err)
    const { state } = mount({})
    await expect(
      state.handleDownloadAssetDepreciationDetails({ exportFormat: 'excel' })
    ).resolves.toBe(err)
  })

  it('names the file and wires the download function', () => {
    const { wrapper } = mount({})
    const button = wrapper.findComponent({ name: 'ExportButton' })
    expect(button.props('fileName')).toBe('tc:remote_agent_actions')
    expect(button.props('downloadFn')).toBe(
      wrapper.vm.$.setupState.handleDownloadAssetDepreciationDetails
    )
  })
})
