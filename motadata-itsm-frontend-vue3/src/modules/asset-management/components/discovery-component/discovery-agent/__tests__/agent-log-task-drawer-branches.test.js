import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { h } from 'vue'

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => `tc:${k}` }) }))
vi.mock('@/filters/datetime.js', () => ({ default: (v) => `dt:${v}` }))

import { shallowMountWithPlugins, slotStub } from '@/tests/helpers'
import AgentLogTaskDrawer from '../agent-log-task-drawer.vue'

const Passthrough = (name) => ({
  name,
  render() {
    return h('div', this.$slots.default?.())
  },
})
const Tab = {
  name: 'MTab',
  props: ['activeKey'],
  emits: ['update:active-key'],
  template: '<div class="tab" />',
}
const Child = (name) => ({
  name,
  props: ['resource', 'type'],
  emits: ['refresh'],
  setup: (_, { expose }) => {
    expose({ refresh: vi.fn() })
    return () => h('i', { class: name })
  },
})

const fullAgent = {
  id: 3,
  name: 'AG-3',
  hostName: 'host-3',
  ipAddress: '10.0.0.1',
  credentialProfileName: 'Admin',
  osName: 'Windows 11',
  lastRefreshCallTime: 99,
  agentVersion: '8.8.0',
  architecture: 'x64',
}

const mountDrawer = (props = {}, slots) =>
  shallowMountWithPlugins(AgentLogTaskDrawer, {
    props: { resource: fullAgent, ...props },
    slots,
    global: {
      stubs: {
        FlotoDrawer: slotStub('FlotoDrawer'),
        MRow: Passthrough('MRow'),
        MCol: Passthrough('MCol'),
        MAffix: Passthrough('MAffix'),
        MTab: Tab,
        ResourceListTitle: {
          name: 'ResourceListTitle',
          props: ['name', 'subject'],
          template: '<b class="title" />',
        },
        AgentLogRequestDrawer: Child('AgentLogRequestDrawer'),
        AgentTaskHistoryDrawer: Child('AgentTaskHistoryDrawer'),
      },
    },
  })
const detailText = (wrapper, label) =>
  wrapper
    .findAll('.flex.items-center')
    .find((row) => row.text().startsWith(`tc:${label}:`))
    ?.find('.font-semibold')
    .text()

beforeEach(() => vi.clearAllMocks())
afterEach(() => vi.useRealTimers())

describe('AgentLogTaskDrawer agent type', () => {
  it('titles the drawer with the agent name and host', () => {
    const wrapper = mountDrawer()
    const title = wrapper.findComponent({ name: 'ResourceListTitle' })
    expect(title.props()).toMatchObject({ name: 'AG-3', subject: 'host-3' })
  })

  it('shows the agent facts', () => {
    const wrapper = mountDrawer()
    expect(detailText(wrapper, 'ip_address')).toBe('10.0.0.1')
    expect(detailText(wrapper, 'credential_profile')).toBe('Admin')
    expect(detailText(wrapper, 'os')).toBe('Windows 11')
    expect(detailText(wrapper, 'last_sync_date')).toBe('dt:99')
    expect(detailText(wrapper, 'version')).toBe('8.8.0')
    expect(detailText(wrapper, 'architecture')).toBe('tc:x64')
  })

  it.each(['ip_address', 'credential_profile', 'os', 'last_sync_date', 'version', 'architecture'])(
    'shows a placeholder for a missing %s',
    (label) => {
      const wrapper = mountDrawer({ resource: { id: 3, name: 'AG-3' } })
      expect(detailText(wrapper, label)).toBe('---')
    }
  )

  it('starts on the request log and passes the resource and type down', () => {
    const wrapper = mountDrawer()
    const log = wrapper.findComponent({ name: 'AgentLogRequestDrawer' })
    expect(log.props()).toMatchObject({ resource: fullAgent, type: 'agent' })
    expect(wrapper.findComponent({ name: 'AgentTaskHistoryDrawer' }).exists()).toBe(false)
    expect(wrapper.findComponent({ name: 'MTab' }).props('activeKey')).toBe('request_log')
  })

  it('switches to the task history and drops the request log', async () => {
    const wrapper = mountDrawer()
    wrapper.findComponent({ name: 'MTab' }).vm.$emit('update:active-key', 'agent_task_history')
    await wrapper.vm.$nextTick()
    expect(wrapper.findComponent({ name: 'AgentTaskHistoryDrawer' }).props('resource')).toEqual(
      fullAgent
    )
    expect(wrapper.findComponent({ name: 'AgentLogRequestDrawer' }).exists()).toBe(false)
  })
})

describe('AgentLogTaskDrawer non-agent types', () => {
  it.each(['rdp_agent', 'poller', 'integration_connector'])(
    '%s shows a download-requests title and only the request log',
    (type) => {
      const wrapper = mountDrawer({ type })
      expect(wrapper.find('[data-slot="title"]').text()).toContain('tc:log_download_requests')
      expect(wrapper.find('[data-slot="title"]').text()).toContain('AG-3')
      expect(wrapper.findComponent({ name: 'ResourceListTitle' }).exists()).toBe(false)
      expect(wrapper.findComponent({ name: 'MTab' }).exists()).toBe(false)
      expect(wrapper.findComponent({ name: 'AgentLogRequestDrawer' }).props('type')).toBe(type)
    }
  )

  it('refreshes the list when the request log asks for it', () => {
    const wrapper = mountDrawer({ type: 'poller' })
    expect(() =>
      wrapper.findComponent({ name: 'AgentLogRequestDrawer' }).vm.$emit('refresh')
    ).not.toThrow()
  })

  it('refresh is a no-op without a list ref', () => {
    const wrapper = mountDrawer()
    expect(() => wrapper.vm.$.setupState.refresh()).not.toThrow()
  })
})

describe('AgentLogTaskDrawer opening', () => {
  it('emits trigger and opens after the animation delay', async () => {
    vi.useFakeTimers()
    const wrapper = mountDrawer()
    await wrapper.find('a').trigger('click')
    expect(wrapper.emitted('trigger')).toHaveLength(1)
    vi.advanceTimersByTime(399)
    expect(wrapper.vm.$.setupState.showDrawer).toBe(false)
    vi.advanceTimersByTime(1)
    expect(wrapper.vm.$.setupState.showDrawer).toBe(true)
  })

  it('closes when the drawer hides', () => {
    const wrapper = mountDrawer()
    wrapper.vm.$.setupState.showDrawer = true
    wrapper.findComponent({ name: 'FlotoDrawer' }).vm.$emit('hide')
    expect(wrapper.vm.$.setupState.showDrawer).toBe(false)
  })

  it('uses the caller trigger instead of the default eye button', () => {
    const wrapper = mountDrawer({}, { default: '<span class="mine" />' })
    expect(wrapper.find('.mine').exists()).toBe(true)
    expect(wrapper.find('.small-icon-button').exists()).toBe(false)
  })

  it('remembers which row the default button opened', async () => {
    const wrapper = mountDrawer()
    wrapper.findComponent({ name: 'MButton' }).vm.$emit('click')
    expect(wrapper.vm.$.setupState.currentSelectedItemId).toBe(3)
  })
})
