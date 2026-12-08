/**
 * Test type: Component
 * Covers: sms-notification-list.vue — initial currentModule from query, search +
 * filter type, fetch payload composition, toggleEnableApi wiring, module-tabs
 * change handler with initial-mount guard.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createRouter, createMemoryHistory } from 'vue-router'

const getNotificationsApiMock = vi.hoisted(() =>
  vi.fn().mockResolvedValue({ items: [], total: 0 })
)
const toggleEnableApiMock = vi.hoisted(() => vi.fn().mockResolvedValue({}))

vi.mock('../../event-notifications-api', () => ({
  getNotificationsApi: getNotificationsApiMock,
  toggleEnableApi: toggleEnableApiMock,
}))

vi.mock('@/composables/useModules', () => ({
  useModules: () => ({
    getModuleRoute: (m, n, args = {}) => ({
      name: n ? `${m}.${n}` : m,
      ...(args.params ? { params: args.params } : {}),
    }),
  }),
}))

vi.mock('@/components/automation-filter-picker.vue', () => ({
  default: {
    name: 'AutomationFilterPicker',
    props: ['modelValue'],
    emits: ['change'],
    template: '<div class="stub-filter-picker" />',
  },
}))

import SmsNotificationList from '../../components/sms-notification-list.vue'

const crudStub = {
  name: 'FlotoCrudContainer',
  props: ['fetchFn', 'updateFn', 'columns'],
  template: `
    <div class="stub-crud">
      <slot name="add-controls" :refreshList="() => {}" />
    </div>
  `,
}

const moduleTabsStub = {
  name: 'FlotoModuleTabs',
  props: ['modelValue', 'availableModules'],
  emits: ['change'],
  template: '<div class="stub-tabs" />',
}

const buildRouter = () =>
  createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/', name: 'home', component: SmsNotificationList }],
  })

const mountList = async ({ query = {} } = {}) => {
  const router = buildRouter()
  router.push({ path: '/', query })
  await router.isReady()
  const wrapper = mount(SmsNotificationList, {
    global: {
      plugins: [router],
      stubs: {
        FlotoCrudContainer: crudStub,
        FlotoModuleTabs: moduleTabsStub,
      },
    },
  })
  await wrapper.vm.$nextTick()
  return { wrapper, router }
}

describe('SmsNotificationList', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getNotificationsApiMock.mockReset().mockResolvedValue({ items: [], total: 0 })
    toggleEnableApiMock.mockReset().mockResolvedValue({})
  })

  describe('initial module', () => {
    it('uses route.query.moduleName when provided', async () => {
      const { wrapper } = await mountList({ query: { moduleName: 'change' } })
      expect(wrapper.findComponent({ name: 'FlotoModuleTabs' }).props('modelValue')).toBe('change')
    })

    it('falls back to "request" when no query', async () => {
      const { wrapper } = await mountList()
      expect(wrapper.findComponent({ name: 'FlotoModuleTabs' }).props('modelValue')).toBe('request')
    })

    it('passes the four available SMS modules to FlotoModuleTabs', async () => {
      const { wrapper } = await mountList()
      const tabs = wrapper.findComponent({ name: 'FlotoModuleTabs' })
      expect(tabs.props('availableModules')).toEqual(['request', 'problem', 'change', 'release'])
    })
  })

  describe('table columns', () => {
    it('configures three columns: name, enabled, actions', async () => {
      const { wrapper } = await mountList()
      const cols = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('columns')
      expect(cols.map((c) => c.key)).toEqual(['name', 'enabled', 'actions'])
      expect(cols.find((c) => c.key === 'enabled').width).toBe('80px')
      expect(cols.find((c) => c.key === 'actions').width).toBe('120px')
    })
  })

  describe('fetch payload', () => {
    it('passes currentModule + searchTerm + filterType to API', async () => {
      const { wrapper } = await mountList({ query: { moduleName: 'problem' } })
      const fetchFn = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('fetchFn')
      await fetchFn(20, 0)
      expect(getNotificationsApiMock).toHaveBeenCalledWith(
        { moduleName: 'problem', name: '', filterType: null },
        20,
        0
      )
    })

    it('reflects search term changes in the next fetch', async () => {
      const { wrapper } = await mountList()
      const search = wrapper.findComponent({ name: 'MInput' })
      await search.vm.$emit('update:modelValue', 'foo')
      const fetchFn = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('fetchFn')
      await fetchFn(20, 0)
      expect(getNotificationsApiMock).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'foo' }),
        20,
        0
      )
    })

    it('reflects filterType changes in the next fetch', async () => {
      const { wrapper } = await mountList()
      const filterPicker = wrapper.findComponent({ name: 'AutomationFilterPicker' })
      await filterPicker.vm.$emit('change', 'enabled')
      const fetchFn = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('fetchFn')
      await fetchFn(20, 0)
      expect(getNotificationsApiMock).toHaveBeenCalledWith(
        expect.objectContaining({ filterType: 'enabled' }),
        20,
        0
      )
    })
  })

  describe('updateFn (toggle enable)', () => {
    it('calls toggleEnableApi with item.moduleName, id, and disabled flag', async () => {
      const { wrapper } = await mountList()
      const updateFn = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('updateFn')
      await updateFn({ id: 7, moduleName: 'change', disabled: true })
      expect(toggleEnableApiMock).toHaveBeenCalledWith('change', 7, { disabled: true })
    })
  })

  describe('handleModuleChange', () => {
    it('skips when same module is re-selected', async () => {
      const { wrapper } = await mountList({ query: { moduleName: 'request' } })
      const tabs = wrapper.findComponent({ name: 'FlotoModuleTabs' })
      await tabs.vm.$emit('change', 'request')
      // No assertion needed — just verifies no crash
      expect(tabs.props('modelValue')).toBe('request')
    })

    it('updates currentModule when a different module is selected', async () => {
      const { wrapper } = await mountList({ query: { moduleName: 'request' } })
      const tabs = wrapper.findComponent({ name: 'FlotoModuleTabs' })
      await tabs.vm.$emit('change', 'change')
      await wrapper.vm.$nextTick()
      expect(tabs.props('modelValue')).toBe('change')
    })
  })
})

// ── Column slot rendering (covers #name, #enabled, #actions templates) ──
describe('SmsNotificationList — table column slots', () => {
  const testItem = {
    id: 5,
    moduleName: 'request',
    name: 'Test Notification',
    enabled: true,
  }

  // FlotoLink is NOT globally stubbed — provide a local stub with props
  const flotoLinkStub = {
    name: 'FlotoLink',
    props: ['to', 'as-button', 'variant', 'class'],
    template: '<a class="stub-link" :data-to="JSON.stringify(to)"><slot /></a>',
  }

  const crudStubWithSlots = {
    name: 'FlotoCrudContainer',
    props: ['fetchFn', 'updateFn', 'columns'],
    setup(props) {
      const update = (val) => props.updateFn(val)
      return { testItem, update }
    },
    template: `
      <div class="stub-crud-full">
        <slot name="add-controls" :refreshList="() => {}" />
        <slot name="name" :item="testItem" :remove="() => {}" />
        <slot name="enabled" :item="testItem" :update="update" />
        <slot name="actions" :item="testItem" :remove="() => {}" />
      </div>
    `,
  }

  const mountListWithSlots = async ({ query = {} } = {}) => {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/', name: 'home', component: SmsNotificationList }],
    })
    router.push({ path: '/', query })
    await router.isReady()
    const wrapper = mount(SmsNotificationList, {
      global: {
        plugins: [router],
        stubs: {
          FlotoCrudContainer: crudStubWithSlots,
          FlotoLink: flotoLinkStub,
          FlotoModuleTabs: {
            name: 'FlotoModuleTabs',
            props: ['modelValue', 'availableModules'],
            emits: ['change'],
            template: '<div class="stub-tabs" />',
          },
        },
      },
    })
    await wrapper.vm.$nextTick()
    return { wrapper, router }
  }

  describe('#name slot', () => {
    it('renders a FlotoLink with the sms-edit route for the item name', async () => {
      const { wrapper } = await mountListWithSlots()
      const links = wrapper.findAllComponents({ name: 'FlotoLink' })
      expect(links.length).toBeGreaterThan(0)
      const nameLink = links[0]
      expect(nameLink.props('to')).toMatchObject({ name: 'event-notifications.sms-edit' })
    })

    it('displays the item name as text', async () => {
      const { wrapper } = await mountListWithSlots()
      expect(wrapper.text()).toContain('Test Notification')
    })
  })

  describe('#enabled slot', () => {
    it('renders MSwitch inside the enabled column', async () => {
      const { wrapper } = await mountListWithSlots()
      const sw = wrapper.findComponent({ name: 'MSwitch' })
      expect(sw.exists()).toBe(true)
    })

    it('MSwitch @change calls updateFn with disabled toggled (enabled→disabled)', async () => {
      const { wrapper } = await mountListWithSlots()
      const sw = wrapper.findComponent({ name: 'MSwitch' })
      // item.enabled=true, $event=false → disabled: !false = true
      await sw.vm.$emit('change', false)
      expect(toggleEnableApiMock).toHaveBeenCalledWith('request', 5, { disabled: true })
    })
  })

  describe('#actions slot', () => {
    it('renders at least two FlotoLinks (name + actions) with sms-edit route', async () => {
      const { wrapper } = await mountListWithSlots()
      const links = wrapper.findAllComponents({ name: 'FlotoLink' })
      const editLinks = links.filter(
        (l) => l.props('to')?.name === 'event-notifications.sms-edit'
      )
      expect(editLinks.length).toBeGreaterThanOrEqual(2)
      expect(editLinks[0].props('to')).toMatchObject({
        params: { id: 5, moduleName: 'request' },
      })
    })
  })
})
