/**
 * Test type: Component
 * Covers: views/list.vue — initial currentTab from route.query.type,
 * hasRequestModule controls SMS tab visibility, conditional rendering of
 * embedded list/edit components per active tab.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { ref } from 'vue'
import { createRouter, createMemoryHistory } from 'vue-router'

const availableModulesRef = ref([])

vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({ availableModules: availableModulesRef }),
}))

vi.mock('../../../email-notification/views/list.vue', () => ({
  default: {
    name: 'EmailNotificationList',
    template: '<div class="stub-email-list" />',
  },
}))

vi.mock('../../components/sms-notification-list.vue', () => ({
  default: {
    name: 'SmsNotificationList',
    template: '<div class="stub-sms-list" />',
  },
}))

vi.mock('../../components/sms-gatway-config-tab.vue', () => ({
  default: {
    name: 'SmsGatewayConfigTab',
    props: ['moduleName'],
    template: '<div class="stub-gateway-tab" />',
  },
}))

import List from '../../views/list.vue'

const tabStub = {
  name: 'MTab',
  props: ['activeKey', 'position'],
  emits: ['update:activeKey'],
  template: '<div class="stub-tab"><slot /></div>',
}

const tabPaneStub = {
  name: 'MTabPane',
  props: ['tab'],
  template: '<div class="stub-tab-pane" :data-tab="tab"><slot /></div>',
}

const buildRouter = () =>
  createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/', name: 'home', component: List }],
  })

const mountList = async ({ query = {} } = {}) => {
  const router = buildRouter()
  await router.push({ path: '/', query })
  await router.isReady()
  const wrapper = mount(List, {
    global: {
      plugins: [router],
      stubs: {
        AdminPage: { name: 'AdminPage', template: '<div class="stub-AdminPage"><slot /></div>' },
        MTab: tabStub,
        MTabPane: tabPaneStub,
      },
    },
  })
  await wrapper.vm.$nextTick()
  return { wrapper, router }
}

describe('EventNotificationsList (list.vue)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    availableModulesRef.value = ['request']
  })

  describe('initial currentTab', () => {
    it('reads currentTab from route.query.type when provided', async () => {
      const { wrapper } = await mountList({ query: { type: 'smsNotification' } })
      const tab = wrapper.findComponent({ name: 'MTab' })
      expect(tab.props('activeKey')).toBe('smsNotification')
    })

    it('falls back to "emailNotification" when query.type is missing', async () => {
      const { wrapper } = await mountList()
      const tab = wrapper.findComponent({ name: 'MTab' })
      expect(tab.props('activeKey')).toBe('emailNotification')
    })
  })

  describe('SMS tab visibility (hasRequestModule)', () => {
    it('shows the SMS notification tab when REQUEST module is licensed', async () => {
      availableModulesRef.value = ['request']
      const { wrapper } = await mountList()
      const tabKeys = wrapper
        .findAllComponents({ name: 'MTabPane' })
        .map((p) => p.attributes('data-tab'))
      expect(tabKeys).toContain('sms_notification')
    })

    it('hides the SMS notification tab when REQUEST module is missing', async () => {
      availableModulesRef.value = ['change', 'problem']
      const { wrapper } = await mountList()
      const tabKeys = wrapper
        .findAllComponents({ name: 'MTabPane' })
        .map((p) => p.attributes('data-tab'))
      expect(tabKeys).not.toContain('sms_notification')
    })

    it('always shows app_notification + sms_gateway_configuration tabs', async () => {
      availableModulesRef.value = []
      const { wrapper } = await mountList()
      const tabKeys = wrapper
        .findAllComponents({ name: 'MTabPane' })
        .map((p) => p.attributes('data-tab'))
      expect(tabKeys).toContain('app_notification')
      expect(tabKeys).toContain('sms_gateway_configuration')
    })
  })

  describe('conditional pane rendering', () => {
    it('renders EmailNotificationList only when emailNotification tab is active', async () => {
      const { wrapper } = await mountList({ query: { type: 'emailNotification' } })
      expect(wrapper.findComponent({ name: 'EmailNotificationList' }).exists()).toBe(true)
      expect(wrapper.findComponent({ name: 'SmsNotificationList' }).exists()).toBe(false)
      expect(wrapper.findComponent({ name: 'SmsGatewayConfigTab' }).exists()).toBe(false)
    })

    it('renders SmsNotificationList only when smsNotification tab is active', async () => {
      availableModulesRef.value = ['request']
      const { wrapper } = await mountList({ query: { type: 'smsNotification' } })
      expect(wrapper.findComponent({ name: 'SmsNotificationList' }).exists()).toBe(true)
      expect(wrapper.findComponent({ name: 'EmailNotificationList' }).exists()).toBe(false)
    })

    it('renders SmsGatewayConfigTab only when smsGatewayConfiguration tab is active', async () => {
      const { wrapper } = await mountList({ query: { type: 'smsGatewayConfiguration' } })
      expect(wrapper.findComponent({ name: 'SmsGatewayConfigTab' }).exists()).toBe(true)
    })
  })

  describe('SMSGatwayConfigTab prop', () => {
    it('passes Constants.REQUEST as moduleName', async () => {
      const { wrapper } = await mountList({ query: { type: 'smsGatewayConfiguration' } })
      const tab = wrapper.findComponent({ name: 'SmsGatewayConfigTab' })
      expect(tab.props('moduleName')).toBe('request')
    })
  })

  describe('AdminPage wrapping', () => {
    it('renders inside AdminPage with FlotoFixedView', async () => {
      const { wrapper } = await mountList()
      expect(wrapper.findComponent({ name: 'FlotoFixedView' }).exists()).toBe(true)
    })
  })
})
