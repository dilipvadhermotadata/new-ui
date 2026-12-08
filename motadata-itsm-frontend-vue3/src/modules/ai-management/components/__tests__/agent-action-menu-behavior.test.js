import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { h } from 'vue'
import { mount, flushPromises } from '@vue/test-utils'

const push = vi.hoisted(() => vi.fn())
const errorNotification = vi.hoisted(() => vi.fn())

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/composables/useModules', () => ({
  useModules: () => ({ getModuleRoute: (mod, name, opts) => ({ mod, name, ...opts }) }),
}))
vi.mock('@/composables/useNotifications', () => ({
  useNotifications: () => ({ errorNotification }),
}))
vi.mock('vue-router', async (importOriginal) => ({
  ...(await importOriginal()),
  useRouter: () => ({ push }),
}))
vi.mock('../../ai-management-api', () => ({
  deleteAiModelApi: vi.fn(() => Promise.resolve({})),
  cloneAiAgentApi: vi.fn(),
  bulkRestoreApi: vi.fn(() => Promise.resolve({})),
  bulkDeleteApi: vi.fn(() => Promise.resolve({})),
}))

import Constants from '@/constants'
import * as api from '../../ai-management-api'
import AgentActionMenu from '../agent-action-menu.vue'

const passthrough = (name) => ({
  name,
  render() {
    return h('div', { class: name }, [
      this.$slots.trigger?.(),
      this.$slots.default?.(),
      this.$slots.menu?.(),
    ])
  },
})
const itemStub = (name) => ({
  name,
  props: [
    'moduleName',
    'resourceName',
    'handleArchiveRequests',
    'handleRestoreItems',
    'handleDeleteItems',
  ],
  emits: ['done', 'trigger'],
  render: () => h('span', { class: name }),
})

const stubs = {
  MTooltip: passthrough('MTooltip'),
  MDropdown: passthrough('MDropdown'),
  MMenu: passthrough('MMenu'),
  MMenuItem: {
    name: 'MMenuItem',
    emits: ['click'],
    render() {
      return h(
        'button',
        { class: 'menu-item', onClick: (e) => this.$emit('click', e) },
        this.$slots.default?.()
      )
    },
  },
  MButton: {
    name: 'MButton',
    emits: ['click'],
    render() {
      return h(
        'button',
        { class: 'm-btn', onClick: () => this.$emit('click') },
        this.$slots.default?.()
      )
    },
  },
  MIcon: {
    props: ['name'],
    render() {
      return h('i', { 'data-icon': this.name })
    },
  },
  Archive: itemStub('Archive'),
  Delete: itemStub('Delete'),
  Restore: itemStub('Restore'),
  Clone: itemStub('Clone'),
  VersionHistoryDrawer: {
    name: 'VersionHistoryDrawer',
    props: ['open', 'agentUuid', 'formData'],
    render: () => h('div'),
  },
}

const agent = { id: 7, uuid: 'u-7', name: 'Bot' }
let wrapper
const mountMenu = (props) => {
  wrapper = mount(AgentActionMenu, { props: { agent, ...props }, global: { stubs } })
  return wrapper
}
const icons = () =>
  wrapper
    .findAll('i')
    .map((i) => i.attributes('data-icon'))
    .filter((n) => n !== 'ellipsis-v')

describe('agent-action-menu behavior', () => {
  beforeEach(() => vi.clearAllMocks())
  afterEach(() => wrapper?.unmount())

  describe.each(['inline', 'dropdown'])('%s mode visibility', (mode) => {
    it.each([
      [{}, ['pencil'], []],
      [{ showPreview: true }, ['pencil', 'eye'], []],
      [{ showEdit: false, showPreview: true }, ['eye'], []],
      [{ showRestore: true }, [], ['Restore']],
      [{ showArchive: true, showDelete: true }, ['pencil'], ['Archive', 'Delete']],
    ])('props %j', (props, expectedIcons, items) => {
      mountMenu({ mode, ...props })
      expect(icons()).toEqual(expectedIcons)
      for (const n of ['Archive', 'Delete', 'Restore']) {
        expect(wrapper.findComponent({ name: n }).exists()).toBe(items.includes(n))
      }
    })
  })

  it('renders the kebab trigger only in dropdown mode', () => {
    mountMenu({ mode: 'dropdown' })
    expect(wrapper.find('[data-icon="ellipsis-v"]').exists()).toBe(true)
    wrapper.unmount()
    mountMenu({ mode: 'inline' })
    expect(wrapper.find('[data-icon="ellipsis-v"]').exists()).toBe(false)
  })

  describe.each([
    [Constants.AI_AGENT, 'edit', 'view'],
    [Constants.AI_TEAM, 'edit-team', 'view-team'],
  ])('%s navigation', (moduleName, editRoute, viewRoute) => {
    it.each(['inline', 'dropdown'])('edit and preview route in %s mode', async (mode) => {
      mountMenu({ mode, moduleName, showPreview: true })
      const sel = mode === 'inline' ? 'button.m-btn' : 'button.menu-item'
      const clickable = wrapper.findAll(sel)
      await clickable[0].trigger('click')
      expect(push).toHaveBeenLastCalledWith({
        mod: 'ai-studio',
        name: editRoute,
        params: { id: 7 },
      })
      expect(wrapper.emitted('edit')[0]).toEqual([agent])
      await clickable[1].trigger('click')
      expect(push).toHaveBeenLastCalledWith({
        mod: 'ai-studio',
        name: viewRoute,
        params: { id: 7 },
      })
      expect(wrapper.emitted('preview')[0]).toEqual([agent])
    })
  })

  it('emits edit without navigating when the agent has no id', async () => {
    mountMenu({ mode: 'inline', agent: { name: 'draft' } })
    await wrapper.find('button.m-btn').trigger('click')
    expect(push).not.toHaveBeenCalled()
    expect(wrapper.emitted('edit')).toHaveLength(1)
  })

  it('passes agent uuid and data to the version history drawer', () => {
    mountMenu({ mode: 'inline', showVersionHistory: true })
    expect(wrapper.findComponent({ name: 'VersionHistoryDrawer' }).props()).toMatchObject({
      agentUuid: 'u-7',
      open: false,
      formData: agent,
    })
  })

  it('falls back to an empty uuid when the agent has none', () => {
    mountMenu({ mode: 'dropdown', showVersionHistory: true, agent: { id: 1 } })
    expect(wrapper.findComponent({ name: 'VersionHistoryDrawer' }).props('agentUuid')).toBe('')
  })

  it('does not render the drawer unless version history is enabled', () => {
    mountMenu({ mode: 'inline' })
    expect(wrapper.findComponent({ name: 'VersionHistoryDrawer' }).exists()).toBe(false)
  })

  describe('archive', () => {
    it('archives through the delete API then emits archive', async () => {
      mountMenu({ mode: 'inline', showArchive: true })
      const arch = wrapper.findComponent({ name: 'Archive' })
      expect(arch.props('resourceName')).toBe('Bot')
      await arch.props('handleArchiveRequests')()
      expect(api.deleteAiModelApi).toHaveBeenCalledWith(Constants.AI_AGENT, [7])
      expect(wrapper.emitted('archive')).toHaveLength(1)
    })

    it('skips the API when the agent has no id', async () => {
      mountMenu({ mode: 'inline', showArchive: true, agent: { title: 'T' } })
      const arch = wrapper.findComponent({ name: 'Archive' })
      expect(arch.props('resourceName')).toBe('T')
      await arch.props('handleArchiveRequests')()
      expect(api.deleteAiModelApi).not.toHaveBeenCalled()
      expect(wrapper.emitted('archive')).toBeUndefined()
    })

    it('emits archive when the item reports done', () => {
      mountMenu({ mode: 'dropdown', showArchive: true })
      wrapper.findComponent({ name: 'Archive' }).vm.$emit('done')
      expect(wrapper.emitted('archive')[0]).toEqual([agent])
    })
  })

  describe.each([
    ['restore', 'Restore', 'handleRestoreItems', 'bulkRestoreApi', 'showRestore'],
    ['delete', 'Delete', 'handleDeleteItems', 'bulkDeleteApi', 'showDelete'],
  ])('%s', (event, comp, handlerProp, apiName, flag) => {
    it('calls the bulk API with the module and id', async () => {
      mountMenu({ mode: 'inline', moduleName: Constants.AI_TEAM, [flag]: true })
      await wrapper.findComponent({ name: comp }).props(handlerProp)()
      expect(api[apiName]).toHaveBeenCalledWith(Constants.AI_TEAM, [7])
    })

    it('resolves without calling the API when the agent has no id', async () => {
      mountMenu({ mode: 'inline', [flag]: true, agent: {} })
      await wrapper.findComponent({ name: comp }).props(handlerProp)()
      expect(api[apiName]).not.toHaveBeenCalled()
    })

    it.each([
      [{ data: { message: 'server says no' } }, 'server says no'],
      [new Error('boom'), 'boom'],
      [{}, 'something_went_wrong'],
    ])('notifies and rethrows on failure %#', async (err, description) => {
      vi.spyOn(console, 'error').mockImplementation(() => {})
      api[apiName].mockRejectedValueOnce(err)
      mountMenu({ mode: 'dropdown', [flag]: true })
      await expect(wrapper.findComponent({ name: comp }).props(handlerProp)()).rejects.toBe(err)
      expect(errorNotification).toHaveBeenCalledWith({ message: 'error', description })
    })

    it('emits the event once the item is done', async () => {
      mountMenu({ mode: 'inline', [flag]: true })
      wrapper.findComponent({ name: comp }).vm.$emit('done')
      await flushPromises()
      expect(wrapper.emitted(event)[0]).toEqual([agent])
    })
  })
})
