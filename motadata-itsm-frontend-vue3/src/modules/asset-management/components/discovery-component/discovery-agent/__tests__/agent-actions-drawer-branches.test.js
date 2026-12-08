import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { h } from 'vue'
import { flushPromises } from '@vue/test-utils'

const mocks = vi.hoisted(() => ({ search: vi.fn(), create: vi.fn(), update: vi.fn() }))

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => `tc:${k}` }) }))
vi.mock('@/modules/remote-deployment/remote-deployment-api', () => ({
  searchRemoteDeploymentApi: (...a) => mocks.search(...a),
  createApi: (...a) => mocks.create(...a),
  updateApi: (...a) => mocks.update(...a),
}))
vi.mock('@/filters/datetime.js', () => ({ default: (v) => `dt:${v}` }))
vi.mock('@/constants', () => ({ default: { AGENT_ACTIONS: 'agent_actions' } }))

import { shallowMountWithPlugins, crudContainerStub, slotStub } from '@/tests/helpers'
import AgentActionsDrawer from '../agent-actions-drawer.vue'

const Button = {
  name: 'MButton',
  props: ['loading', 'id'],
  emits: ['click'],
  template: '<button :id="id" :data-loading="loading" @click="$emit(\'click\')"><slot /></button>',
}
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
const Child = (name, props) => ({ name, props, template: `<i class="${name}" />` })

const mountDrawer = ({ items = [{ id: 1 }], editingItem = null, slots } = {}) => {
  const crud = crudContainerStub({ items, editingItem })
  const wrapper = shallowMountWithPlugins(AgentActionsDrawer, {
    slots,
    global: {
      stubs: {
        FlotoCrudContainer: crud.stub,
        FlotoDrawer: slotStub('FlotoDrawer'),
        MButton: Button,
        MRow: Passthrough('MRow'),
        MCol: Passthrough('MCol'),
        MTooltip: Tooltip,
        FlotoSearchBar: { name: 'FlotoSearchBar', emits: ['change'], template: '<div />' },
        AgentActionStatusTag: Child('AgentActionStatusTag', ['status']),
        AgentActionsViewDrawer: Child('AgentActionsViewDrawer', ['resource']),
        CancelAgentActions: Child('CancelAgentActions', [
          'resource',
          'moduleName',
          'updateApi',
          'refreshList',
        ]),
        AgentActionsForm: Child('AgentActionsForm', ['formData', 'resetForm']),
        ResourceListTitle: Child('ResourceListTitle', ['name']),
        FlotoUserDrawer: Child('FlotoUserDrawer', ['userId']),
      },
    },
  })
  return { wrapper, crud, state: wrapper.vm.$.setupState }
}
const cell = (wrapper, key) => wrapper.find(`.stub-FlotoCrudContainer [data-slot="${key}"]`)

beforeEach(() => {
  vi.clearAllMocks()
  mocks.search.mockResolvedValue({ items: [], total: 0 })
  mocks.create.mockImplementation((d) => Promise.resolve(d))
  mocks.update.mockImplementation((d) => Promise.resolve(d))
})
afterEach(() => vi.useRealTimers())

describe('AgentActionsDrawer cells', () => {
  const full = {
    id: 1,
    name: 'ACT-1',
    agentActionType: 'system_reboot',
    createdById: 4,
    createdAt: 10,
    installAfterTime: 20,
    expireTime: 30,
    updatedTime: 40,
    remoteDeployStage: 'in_progress',
    totalInstallations: 5,
    totalSuccessfulAgentTasks: 3,
    totalFailedAgentTasks: 2,
  }

  it('renders every populated cell', () => {
    const { wrapper } = mountDrawer({ items: [full] })
    expect(cell(wrapper, 'name').findComponent({ name: 'ResourceListTitle' }).props('name')).toBe(
      'ACT-1'
    )
    expect(cell(wrapper, 'agentActionType').text()).toBe('tc:system_reboot')
    expect(
      cell(wrapper, 'createdById').findComponent({ name: 'FlotoUserDrawer' }).props('userId')
    ).toBe(4)
    expect(cell(wrapper, 'createdAt').text()).toBe('dt:10')
    expect(cell(wrapper, 'installAfterTime').text()).toBe('dt:20')
    expect(cell(wrapper, 'expireTime').text()).toBe('dt:30')
    expect(wrapper.findComponent({ name: 'AgentActionStatusTag' }).props('status')).toBe(
      'in_progress'
    )
    expect(cell(wrapper, 'totalInstallations').text()).toBe('5')
    expect(cell(wrapper, 'totalSuccessfulAgentTasks').find('.text-success').text()).toBe('3')
    expect(cell(wrapper, 'totalFailedAgentTasks').find('.text-secondary-red').text()).toBe('2')
  })

  it.each(['agentActionType', 'createdById', 'createdAt', 'installAfterTime', 'expireTime'])(
    'shows a placeholder in %s when empty',
    (key) => {
      const { wrapper } = mountDrawer({ items: [{ id: 1, remoteDeployStage: 'in_progress' }] })
      expect(cell(wrapper, key).text()).toBe('---')
    }
  )

  it.each(['draft', 'ready_to_deploy', 'cancelled'])(
    'stage %s has no agent tasks yet so the counters show a placeholder',
    (stage) => {
      const { wrapper } = mountDrawer({ items: [{ ...full, remoteDeployStage: stage }] })
      ;['totalInstallations', 'totalSuccessfulAgentTasks', 'totalFailedAgentTasks'].forEach((k) =>
        expect(cell(wrapper, k).text()).toBe('---')
      )
    }
  )

  it('counts missing totals as zero once tasks exist, without colouring them', () => {
    const { wrapper } = mountDrawer({ items: [{ id: 1, remoteDeployStage: 'completed' }] })
    expect(cell(wrapper, 'totalInstallations').text()).toBe('0')
    expect(cell(wrapper, 'totalSuccessfulAgentTasks').text()).toBe('0')
    expect(cell(wrapper, 'totalSuccessfulAgentTasks').find('.text-success').exists()).toBe(false)
    expect(cell(wrapper, 'totalFailedAgentTasks').find('.text-secondary-red').exists()).toBe(false)
  })

  it('shows the updated time only when present', () => {
    const { wrapper } = mountDrawer({ items: [{ id: 1 }] })
    expect(cell(wrapper, 'updatedTime').exists()).toBe(false)
  })
})

describe('AgentActionsDrawer row actions', () => {
  it.each([
    ['draft', true, true],
    ['ready_to_deploy', false, true],
    ['in_progress', false, true],
    ['completed', false, false],
    ['cancelled', false, false],
  ])('stage %s -> edit:%s cancel:%s', (stage, edit, cancel) => {
    const { wrapper } = mountDrawer({ items: [{ id: 1, remoteDeployStage: stage }] })
    const actions = cell(wrapper, 'actions')
    expect(actions.find('.tip').exists()).toBe(edit)
    expect(actions.findComponent({ name: 'CancelAgentActions' }).exists()).toBe(cancel)
    expect(actions.findComponent({ name: 'AgentActionsViewDrawer' }).exists()).toBe(true)
  })

  it('edits the row from the pencil button', async () => {
    const { wrapper, crud } = mountDrawer({ items: [{ id: 1, remoteDeployStage: 'draft' }] })
    await cell(wrapper, 'actions').find('button').trigger('click')
    expect(crud.spies.edit).toHaveBeenCalledWith({ id: 1, remoteDeployStage: 'draft' })
  })

  it('wires cancel to the update api and list refresh', () => {
    const { wrapper, crud } = mountDrawer({ items: [{ id: 1, remoteDeployStage: 'in_progress' }] })
    const cancel = wrapper.findComponent({ name: 'CancelAgentActions' })
    expect(cancel.props('moduleName')).toBe('agent_actions')
    cancel.props('refreshList')()
    expect(crud.exposed.refresh).toHaveBeenCalled()
    cancel.props('updateApi')({ id: 1 }) // goes through updateAgentAction
    expect(mocks.update).toHaveBeenCalled()
  })
})

describe('AgentActionsDrawer opening', () => {
  it('emits trigger and opens after the drawer animation delay', async () => {
    vi.useFakeTimers()
    const { wrapper, state } = mountDrawer()
    await wrapper.find('a').trigger('click')
    expect(wrapper.emitted('trigger')).toHaveLength(1)
    vi.advanceTimersByTime(399)
    expect(state.showDrawer).toBe(false)
    vi.advanceTimersByTime(1)
    expect(state.showDrawer).toBe(true)
  })

  it('renders the default trigger button unless the caller provides one', () => {
    expect(mountDrawer().wrapper.find('#agent-actions-btn').text()).toBe('tc:agent_actions')
    const custom = mountDrawer({ slots: { default: '<span class="mine">open</span>' } }).wrapper
    expect(custom.find('.mine').exists()).toBe(true)
    expect(custom.find('#agent-actions-btn').exists()).toBe(false)
  })

  it('closes when the drawer asks to hide', async () => {
    const { wrapper, state } = mountDrawer()
    state.showDrawer = true
    wrapper.findComponent({ name: 'FlotoDrawer' }).vm.$emit('hide')
    expect(state.showDrawer).toBe(false)
  })
})

describe('AgentActionsDrawer search and fetch', () => {
  it('searches the action list with the applied criteria', async () => {
    const { wrapper, crud, state } = mountDrawer()
    const criteria = { quals: [{ field: 'x' }] }
    wrapper.findComponent({ name: 'FlotoSearchBar' }).vm.$emit('change', criteria)
    expect(crud.spies.refreshList).toHaveBeenCalled()
    mocks.search.mockResolvedValue({ items: [{ id: 2 }], total: 1 })
    const page = await state.getAgentActions(10, 20, { key: 'name' })
    expect(mocks.search).toHaveBeenCalledWith('agent_actions', criteria, 10, 20, { key: 'name' })
    expect(page).toEqual({ items: [{ id: 2 }], total: 1 })
  })
})

describe('AgentActionsDrawer form', () => {
  it.each([
    [{ id: 5 }, 'edit_action_task'],
    [{}, 'create_action_task'],
  ])('titles the form for %j as %s', (editingItem, title) => {
    const { wrapper } = mountDrawer({ editingItem })
    expect(wrapper.find('[data-slot="form-header"]').text()).toBe(title)
  })

  it('passes the item to the action form', () => {
    const item = { id: 5 }
    const { wrapper } = mountDrawer({ editingItem: item })
    expect(wrapper.findComponent({ name: 'AgentActionsForm' }).props('formData')).toEqual(item)
  })

  it('offers Save as draft while drafting is allowed', () => {
    const { wrapper, state } = mountDrawer({ editingItem: {} })
    expect(wrapper.find('#saveas-draft-btn').exists()).toBe(true)
    expect(state.canSaveAsDraft).toBe(true)
  })

  it('cancel in the form footer cancels the form', async () => {
    const { wrapper, crud } = mountDrawer({ editingItem: {} })
    await wrapper.find('[data-slot="form-actions"] #cancel-btn').trigger('click')
    expect(crud.spies.cancel).toHaveBeenCalled()
  })
})

describe('AgentActionsDrawer publish guard', () => {
  const blocked = {
    agentActionType: 'system_reboot',
    shutdownMode: 'allow_skip_or_postpone',
    allowSkip: false,
    allowUserToPostpone: false,
  }

  it('refuses to publish a power action nobody can respond to and scrolls to the error', () => {
    const scroll = vi.fn()
    const el = document.createElement('div')
    el.id = 'no-user-response-error'
    el.scrollIntoView = scroll
    document.body.appendChild(el)
    const { state } = mountDrawer()
    const submit = vi.fn()
    expect(state.handlePublish(blocked, submit)).toBeUndefined()
    expect(submit).not.toHaveBeenCalled()
    expect(scroll).toHaveBeenCalledWith({ behavior: 'smooth', block: 'center' })
    el.remove()
  })

  it('does not throw when the error banner is not on the page', () => {
    const { state } = mountDrawer()
    expect(() => state.handlePublish(blocked, vi.fn())).not.toThrow()
  })

  it.each([
    ['skip allowed', { ...blocked, allowSkip: true }],
    ['postpone allowed', { ...blocked, allowUserToPostpone: true }],
    ['do-not-disturb mode', { ...blocked, shutdownMode: 'do_not_disturb' }],
    ['force mode', { ...blocked, shutdownMode: 'force' }],
    ['not a power action', { ...blocked, agentActionType: 'upgrade_agent' }],
  ])('publishes when %s', async (_n, item) => {
    const { state } = mountDrawer()
    const submit = vi.fn(() => 'submitted')
    expect(state.handlePublish(item, submit)).toBe('submitted')
    expect(state.publish).toBe(true)
    expect(submit).toHaveBeenCalledWith(item)
  })

  it('save as draft clears the publish flag and submits', () => {
    const { state } = mountDrawer()
    state.publish = true
    const submit = vi.fn(() => 'ok')
    expect(state.handleSaveAsDraft({ a: 1 }, submit)).toBe('ok')
    expect(state.publish).toBe(false)
    expect(submit).toHaveBeenCalledWith({ a: 1 })
  })
})

describe('AgentActionsDrawer create and update payloads', () => {
  it.each([
    [true, 'ready_to_deploy'],
    [false, 'draft'],
  ])('create with publish=%s sends stage %s', async (publish, stage) => {
    const { state } = mountDrawer()
    state.publish = publish
    const result = await state.createAgentAction({ displayName: 'n' })
    expect(mocks.create).toHaveBeenCalledWith(
      { displayName: 'n', remoteDeployStage: stage },
      'agent_actions'
    )
    expect(result.remoteDeployStage).toBe(stage)
    expect(state.processing).toBe(false)
  })

  it.each([
    ['cancelled', true, 'cancelled'],
    ['cancelled', false, 'cancelled'],
    ['draft', true, 'ready_to_deploy'],
    ['draft', false, 'draft'],
  ])('update of a %s item with publish=%s sends stage %s', async (current, publish, stage) => {
    const { state } = mountDrawer()
    state.publish = publish
    await state.updateAgentAction({ id: 1, remoteDeployStage: current })
    expect(mocks.update).toHaveBeenCalledWith({ id: 1, remoteDeployStage: stage }, 'agent_actions')
  })

  it.each(['createAgentAction', 'updateAgentAction'])(
    '%s shows processing while saving and clears it on failure',
    async (fn) => {
      const api = fn === 'createAgentAction' ? mocks.create : mocks.update
      api.mockRejectedValue(new Error('fail'))
      const { state } = mountDrawer()
      const p = state[fn]({ id: 1 }).catch((e) => e.message)
      expect(state.processing).toBe(true)
      expect(await p).toBe('fail')
      expect(state.processing).toBe(false)
    }
  )

  it('refresh reloads the list', async () => {
    const { state, crud } = mountDrawer()
    state.refresh()
    await flushPromises()
    expect(crud.exposed.refresh).toHaveBeenCalled()
  })
})
