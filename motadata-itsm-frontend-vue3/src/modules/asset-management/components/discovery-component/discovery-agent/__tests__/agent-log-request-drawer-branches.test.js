import { describe, it, expect, vi, beforeEach } from 'vitest'
import { h } from 'vue'
import { flushPromises } from '@vue/test-utils'

const mocks = vi.hoisted(() => ({ logApi: vi.fn(), requestApi: vi.fn(), token: { value: 'tok' } }))

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => `tc:${k}` }) }))
vi.mock('@/modules/asset-management/api/discovery-agents-api', () => ({
  getAgentsLogApi: (...a) => mocks.logApi(...a),
  requestLogApi: (...a) => mocks.requestApi(...a),
}))
vi.mock('@/state/auth/authStore', () => ({
  useAuthStore: () => ({
    get accessToken() {
      return mocks.token.value
    },
  }),
}))
vi.mock('@/filters/datetime', () => ({ default: (v) => `dt:${v}` }))

import { shallowMountWithPlugins, crudContainerStub } from '@/tests/helpers'
import AgentLogRequestDrawer from '../agent-log-request-drawer.vue'

const Passthrough = (name) => ({
  name,
  render() {
    return h('div', this.$slots.default?.())
  },
})
const Button = {
  name: 'MButton',
  emits: ['click'],
  template: '<button @click="$emit(\'click\')"><slot /></button>',
}
const Tooltip = {
  name: 'MTooltip',
  render() {
    return h('div', { class: 'tip' }, [this.$slots.trigger?.(), this.$slots.default?.()])
  },
}
const Download = {
  name: 'FlotoDownloadLink',
  props: ['fileName', 'url'],
  template: '<a class="dl" />',
}

const mountDrawer = ({ items = [{ id: 1 }], props = {}, slots } = {}) => {
  const crud = crudContainerStub({ items })
  const wrapper = shallowMountWithPlugins(AgentLogRequestDrawer, {
    props: { resource: { id: 10, name: 'Agent-10' }, ...props },
    slots,
    global: {
      stubs: {
        FlotoCrudContainer: crud.stub,
        MRow: Passthrough('MRow'),
        MCol: Passthrough('MCol'),
        MButton: Button,
        MTooltip: Tooltip,
        FlotoDownloadLink: Download,
      },
    },
  })
  return { wrapper, crud }
}
const cell = (wrapper, key) => wrapper.find(`[data-slot="${key}"]`)

beforeEach(() => {
  vi.clearAllMocks()
  mocks.token.value = 'tok'
  mocks.logApi.mockResolvedValue({ items: [], total: 0 })
  mocks.requestApi.mockResolvedValue({})
})

describe('AgentLogRequestDrawer rows', () => {
  it('formats the dates and translates the state', () => {
    const { wrapper } = mountDrawer({
      items: [{ id: 1, createdTime: 1, updatedTime: 2, state: 'ready' }],
    })
    expect(cell(wrapper, 'createdTime').text()).toBe('dt:1')
    expect(cell(wrapper, 'updatedTime').text()).toBe('dt:2')
    expect(cell(wrapper, 'state').text()).toBe('tc:ready')
  })

  it.each(['createdTime', 'updatedTime', 'state'])(
    'shows a placeholder for a missing %s',
    (key) => {
      const { wrapper } = mountDrawer({ items: [{ id: 1 }] })
      expect(cell(wrapper, key).text()).toBe('---')
    }
  )
})

describe('AgentLogRequestDrawer download action', () => {
  it('offers a download for a ready log on the first page', () => {
    const { wrapper } = mountDrawer({ items: [{ id: 1, fileExists: true }] })
    const link = wrapper.findComponent({ name: 'FlotoDownloadLink' })
    expect(link.props('url')).toBe('/agent/log/download/10')
    expect(link.props('fileName')).toMatch(
      /^Agent-10_agent_log_\d+-\d+-\d{4}_\d+-\d+-\d+_(am|pm)\.zip$/
    )
  })

  it.each([
    ['file not ready', { id: 1, fileExists: false }],
    ['file flag not strictly true', { id: 1, fileExists: 'true' }],
    ['file flag absent', { id: 1 }],
  ])('offers no download when the %s', (_n, item) => {
    const { wrapper } = mountDrawer({ items: [item] })
    expect(wrapper.findComponent({ name: 'FlotoDownloadLink' }).exists()).toBe(false)
  })

  it.each([
    ['agent', '/agent/log/download/10'],
    ['rdp_agent', '/rdpagent/log/download/10'],
    ['integration_connector', '/integration_connector/log/download/10'],
    ['poller', '/poller/log/download/10'],
    ['mystery', undefined],
  ])('type %s downloads from %s', (type, url) => {
    const { wrapper } = mountDrawer({ props: { type } })
    expect(wrapper.vm.$.setupState.downloadLog).toBe(url)
  })

  it('has no download url without an access token', () => {
    mocks.token.value = ''
    const { wrapper } = mountDrawer()
    expect(wrapper.vm.$.setupState.downloadLog).toBeUndefined()
  })

  it('lets the parent replace the action cell through the action slot', () => {
    const { wrapper } = mountDrawer({
      items: [{ id: 5, fileExists: true }],
      slots: { action: ({ item }) => h('em', { class: 'custom' }, `item ${item.id}`) },
    })
    expect(wrapper.find('.custom').text()).toBe('item 5')
    expect(wrapper.findComponent({ name: 'FlotoDownloadLink' }).exists()).toBe(false)
  })
})

describe('AgentLogRequestDrawer requests', () => {
  it('requests a log for the resource and reloads the list afterwards', async () => {
    const { wrapper, crud } = mountDrawer({ props: { type: 'rdp_agent' } })
    await wrapper.find('#req-log-btn, button').trigger('click')
    await flushPromises()
    expect(mocks.requestApi).toHaveBeenCalledWith(10, 'rdp_agent')
    expect(crud.exposed.refresh).toHaveBeenCalled()
  })

  it('pages through the log history for the type and resource', async () => {
    const { wrapper } = mountDrawer({ props: { type: 'poller' } })
    await wrapper.vm.$.setupState.getAgentLogHistory(15, 30)
    expect(mocks.logApi).toHaveBeenCalledWith('poller', 10, 15, 30)
  })

  it('refresh is safe before the list is mounted', () => {
    const { wrapper } = mountDrawer()
    wrapper.vm.$.setupState.listRef = null
    expect(() => wrapper.vm.refresh()).not.toThrow()
  })
})
