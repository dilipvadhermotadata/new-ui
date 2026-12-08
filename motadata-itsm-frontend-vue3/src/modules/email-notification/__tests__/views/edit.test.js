/**
 * Test type: Component
 * Covers: views/edit.vue — fetch by route params (success populates,
 * failure replaces to 404), backRoute 4 branches, available keywords source
 * switch (service-catalog vs asset-consumable vs default), save flow.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createRouter, createMemoryHistory } from 'vue-router'

const getNotificationApiMock = vi.hoisted(() =>
  vi.fn().mockResolvedValue({
    id: 1,
    name: 'Test Notification',
    moduleName: 'request',
    enabled: true,
    notifyDays: 0,
  })
)
const updateNotificationApiMock = vi.hoisted(() => vi.fn().mockResolvedValue({}))

const getKeywordsApiMock = vi.hoisted(() => vi.fn().mockResolvedValue({ keywords: [] }))
const getServiceCatalogKeywordsApiMock = vi.hoisted(() =>
  vi.fn().mockResolvedValue({ keywords: ['svc-keyword'] })
)

vi.mock('../../email-notification-api', () => ({
  getNotificationApi: getNotificationApiMock,
  updateNotificationApi: updateNotificationApiMock,
}))

vi.mock('@/state/keyword/api', () => ({
  getKeywordsApi: getKeywordsApiMock,
  getServiceCatalogKeywordsApi: getServiceCatalogKeywordsApiMock,
}))

vi.mock('@/composables/useModules', () => ({
  useModules: () => ({
    getModuleRoute: (m, n, args = {}) => ({
      name: `${m}${n ? `.${n}` : ''}`,
      params: args.params,
      query: args.query,
    }),
  }),
}))

vi.mock('../../components/manage-subscriber-form.vue', () => ({
  default: {
    name: 'ManageSubscriberForm',
    props: ['modelValue', 'moduleName', 'daysInputEnable', 'daysReminderEnable'],
    emits: ['update:modelValue'],
    template: '<div class="stub-subscriber-form" />',
  },
}))

vi.mock('../../components/email-notification-input.vue', () => ({
  default: {
    name: 'EmailNotificationActionInput',
    props: ['modelValue', 'moduleName', 'availableKeywords', 'emailContentStyle'],
    emits: ['update:modelValue'],
    template: '<div class="stub-email-notification-input" />',
  },
}))

vi.mock('../../components/hardware-change-configuration-drawer.vue', () => ({
  default: {
    name: 'HardwareChangeConfigurationDrawer',
    props: ['notification'],
    template: '<div class="stub-hw-drawer" />',
  },
}))

vi.mock('../../components/usb-detection-configuration-drawer.vue', () => ({
  default: {
    name: 'USBDetectionConfigurationDrawer',
    props: ['notification'],
    template: '<div class="stub-usb-drawer" />',
  },
}))

import Edit from '../../views/edit.vue'

const formStub = {
  name: 'FlotoForm',
  emits: ['submit'],
  template:
    '<form class="stub-form" @submit.prevent="$emit(\'submit\')"><slot /><slot name="submit" /></form>',
}

const pageHeaderStub = {
  name: 'FlotoPageHeader',
  props: ['backLink', 'title', 'useDivider', 'usePadding'],
  template:
    '<div class="stub-page-header" :data-title="title"><slot /><slot name="after-title" /></div>',
}

const linkStub = {
  name: 'FlotoLink',
  props: ['to', 'asButton', 'variant'],
  template: '<a class="stub-link"><slot /></a>',
}

const buildRouter = (params = { moduleName: 'request', id: '5' }, query = {}) =>
  createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', component: { template: '<div />' } },
      {
        name: 'event-notifications.edit',
        path: '/edit/:moduleName/:id',
        component: { template: '<div />' },
      },
    ],
  })

const mountEdit = async ({ params = { moduleName: 'request', id: '5' }, query = {} } = {}) => {
  const router = buildRouter()
  router.push({
    name: 'event-notifications.edit',
    params,
    query,
  })
  await router.isReady()
  const pushSpy = vi.spyOn(router, 'push').mockResolvedValue()
  const replaceSpy = vi.spyOn(router, 'replace').mockResolvedValue()
  const wrapper = mount(Edit, {
    global: {
      plugins: [router],
      stubs: {
        FlotoForm: formStub,
        FlotoPageHeader: pageHeaderStub,
        FlotoLink: linkStub,
      },
    },
  })
  await new Promise((r) => setTimeout(r, 0))
  await wrapper.vm.$nextTick()
  return { wrapper, router, pushSpy, replaceSpy }
}

describe('EditEmailNotificaiton (edit.vue)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getNotificationApiMock.mockReset().mockResolvedValue({
      id: 1,
      name: 'Test',
      moduleName: 'request',
      enabled: true,
      notifyDays: 0,
    })
    updateNotificationApiMock.mockReset().mockResolvedValue({})
  })

  describe('fetch flow', () => {
    it('fetches notification with route params on setup', async () => {
      await mountEdit({ params: { moduleName: 'request', id: '7' } })
      expect(getNotificationApiMock).toHaveBeenCalledWith('request', '7')
    })

    it('populates notification ref on success', async () => {
      getNotificationApiMock.mockResolvedValueOnce({
        id: 9,
        name: 'Loaded',
        moduleName: 'asset',
        enabled: true,
        notifyDays: 0,
      })
      const { wrapper } = await mountEdit()
      const subscriber = wrapper.findComponent({ name: 'ManageSubscriberForm' })
      expect(subscriber.props('modelValue')).toMatchObject({ name: 'Loaded' })
    })

    it('redirects to 404 when fetch rejects', async () => {
      getNotificationApiMock.mockRejectedValueOnce(new Error('not found'))
      const { replaceSpy } = await mountEdit()
      expect(replaceSpy).toHaveBeenCalledWith({ name: '404' })
    })

    it('sets daysInputEnable when notifyDays > 0 and module is not auto_*_create', async () => {
      getNotificationApiMock.mockResolvedValueOnce({
        id: 1,
        name: 'X',
        moduleName: 'asset',
        notifyDays: 5,
      })
      const { wrapper } = await mountEdit()
      const subscriber = wrapper.findComponent({ name: 'ManageSubscriberForm' })
      expect(subscriber.props('daysInputEnable')).toBe(true)
    })

    it('keeps daysInputEnable false for auto_ticket_create module', async () => {
      getNotificationApiMock.mockResolvedValueOnce({
        id: 1,
        name: 'X',
        moduleName: 'auto_ticket_create',
        notifyDays: 5,
      })
      const { wrapper } = await mountEdit({
        params: { moduleName: 'auto_ticket_create', id: '1' },
      })
      const subscriber = wrapper.findComponent({ name: 'ManageSubscriberForm' })
      expect(subscriber.props('daysInputEnable')).toBe(false)
    })

    it('sets daysReminderEnable when notifyReminderDays is in response', async () => {
      getNotificationApiMock.mockResolvedValueOnce({
        id: 1,
        name: 'X',
        moduleName: 'asset',
        notifyReminderDays: 3,
      })
      const { wrapper } = await mountEdit()
      const subscriber = wrapper.findComponent({ name: 'ManageSubscriberForm' })
      expect(subscriber.props('daysReminderEnable')).toBe(true)
    })
  })

  describe('backRoute branches', () => {
    it('returns service-catalog edit route when notification is service_catalog with parentId query', async () => {
      getNotificationApiMock.mockResolvedValueOnce({
        id: 1,
        moduleName: 'service_catalog',
      })
      const { wrapper } = await mountEdit({
        params: { moduleName: 'service_catalog', id: '1' },
        query: { parentId: '99' },
      })
      const link = wrapper.findComponent({ name: 'FlotoLink' })
      expect(link.props('to')).toMatchObject({
        name: 'service-catalog.edit',
        params: { id: '99', tabName: 'email_notification' },
      })
    })

    it('returns asset-consumable back route for QUANTITY_DETAILS module', async () => {
      getNotificationApiMock.mockResolvedValueOnce({
        id: 1,
        moduleName: 'quantity_details',
      })
      const { wrapper } = await mountEdit({
        params: { moduleName: 'quantity_details', id: '1' },
      })
      const link = wrapper.findComponent({ name: 'FlotoLink' })
      expect(link.props('to')).toMatchObject({
        name: 'event-notifications',
        query: expect.objectContaining({ moduleName: 'quantity_details' }),
      })
    })

    it('returns asset-update back route when route.params.moduleName is ASSET_UPDATE', async () => {
      getNotificationApiMock.mockResolvedValueOnce({
        id: 1,
        moduleName: 'asset',
      })
      const { wrapper } = await mountEdit({
        params: { moduleName: 'asset_update', id: '1' },
      })
      const link = wrapper.findComponent({ name: 'FlotoLink' })
      expect(link.props('to')).toMatchObject({
        name: 'event-notifications',
        query: expect.objectContaining({ moduleName: 'asset_update' }),
      })
    })

    it('returns default back route using notification.moduleName', async () => {
      getNotificationApiMock.mockResolvedValueOnce({
        id: 1,
        moduleName: 'request',
      })
      const { wrapper } = await mountEdit()
      const link = wrapper.findComponent({ name: 'FlotoLink' })
      expect(link.props('to')).toMatchObject({
        name: 'event-notifications',
        query: { type: 'emailNotification', moduleName: 'request' },
      })
    })
  })

  describe('availableKeywords source', () => {
    it('uses serviceCatalogSupportedData.keywords when service_catalog module + parentId', async () => {
      getNotificationApiMock.mockResolvedValueOnce({
        id: 1,
        moduleName: 'service_catalog',
      })
      getServiceCatalogKeywordsApiMock.mockResolvedValueOnce({ keywords: ['svc-kw'] })
      const { wrapper } = await mountEdit({
        params: { moduleName: 'service_catalog', id: '1' },
        query: { parentId: '99' },
      })
      await new Promise((r) => setTimeout(r, 0))
      await wrapper.vm.$nextTick()

      expect(getServiceCatalogKeywordsApiMock).toHaveBeenCalledWith('99')
      const input = wrapper.findComponent({ name: 'EmailNotificationActionInput' })
      expect(input.props('availableKeywords')).toEqual(['svc-kw'])
    })

    it('uses supportedData (raw) for asset-consumable modules', async () => {
      getNotificationApiMock.mockResolvedValueOnce({
        id: 1,
        moduleName: 'allocation_detail',
      })
      getKeywordsApiMock.mockResolvedValueOnce({ all: 'data' })
      const { wrapper } = await mountEdit({
        params: { moduleName: 'allocation_detail', id: '1' },
      })
      await new Promise((r) => setTimeout(r, 0))
      await wrapper.vm.$nextTick()

      expect(getKeywordsApiMock).toHaveBeenCalledWith('allocation_detail')
      const input = wrapper.findComponent({ name: 'EmailNotificationActionInput' })
      expect(input.props('availableKeywords')).toEqual({ all: 'data' })
    })

    it('uses supportedData.keywords (default branch)', async () => {
      // Default — neither service-catalog nor asset-consumable
      const { wrapper } = await mountEdit()
      const input = wrapper.findComponent({ name: 'EmailNotificationActionInput' })
      // Default supportedData is empty object → keywords is undefined
      expect(input.props('availableKeywords')).toBeUndefined()
    })
  })

  describe('special drawers visibility', () => {
    it('shows HardwareChangeConfigurationDrawer for the hardware-change notification', async () => {
      getNotificationApiMock.mockResolvedValueOnce({
        id: 1,
        moduleName: 'asset',
        name: 'Notify Subscribers When Hardware Change Detects',
      })
      const { wrapper } = await mountEdit()
      expect(wrapper.findComponent({ name: 'HardwareChangeConfigurationDrawer' }).exists()).toBe(
        true
      )
    })

    it('shows USBDetectionConfigurationDrawer for the USB-detection notification', async () => {
      getNotificationApiMock.mockResolvedValueOnce({
        id: 1,
        moduleName: 'asset',
        name: 'Notify Subscribers upon USB Device detection',
      })
      const { wrapper } = await mountEdit()
      expect(wrapper.findComponent({ name: 'USBDetectionConfigurationDrawer' }).exists()).toBe(true)
    })

    it('hides both drawers for ordinary notifications', async () => {
      getNotificationApiMock.mockResolvedValueOnce({
        id: 1,
        moduleName: 'request',
        name: 'Generic notification',
      })
      const { wrapper } = await mountEdit()
      expect(wrapper.findComponent({ name: 'HardwareChangeConfigurationDrawer' }).exists()).toBe(
        false
      )
      expect(wrapper.findComponent({ name: 'USBDetectionConfigurationDrawer' }).exists()).toBe(
        false
      )
    })
  })

  describe('save flow', () => {
    it('calls updateNotificationApi and navigates back on success', async () => {
      const { wrapper, pushSpy } = await mountEdit()
      const form = wrapper.findComponent({ name: 'FlotoForm' })
      await form.vm.$emit('submit')
      await new Promise((r) => setTimeout(r, 0))

      expect(updateNotificationApiMock).toHaveBeenCalled()
      expect(pushSpy).toHaveBeenCalledWith(expect.objectContaining({ name: 'event-notifications' }))
    })

    it('keeps processing flag false when save fails', async () => {
      updateNotificationApiMock.mockRejectedValueOnce(new Error('boom'))
      const { wrapper, pushSpy } = await mountEdit()
      const form = wrapper.findComponent({ name: 'FlotoForm' })
      await form.vm.$emit('submit')
      await new Promise((r) => setTimeout(r, 0))
      // pushed should not be called on rejection
      expect(pushSpy).not.toHaveBeenCalled()
    })
  })

  describe('Review Email Template special case', () => {
    it('hides ManageSubscriberForm for "Review Email Template" notification', async () => {
      getNotificationApiMock.mockResolvedValueOnce({
        id: 1,
        moduleName: 'request',
        name: 'Review Email Template',
      })
      const { wrapper } = await mountEdit()
      expect(wrapper.findComponent({ name: 'ManageSubscriberForm' }).exists()).toBe(false)
    })
  })
  describe('notify_cc_user switch', () => {
    const formItemLabels = (wrapper) =>
      wrapper
        .findAllComponents({ name: 'FlotoFormItem' })
        .map((i) => i.props('label') ?? i.attributes('label'))

    it('shows notify_cc_user when supportCCEmails is true', async () => {
      getNotificationApiMock.mockResolvedValueOnce({
        id: 1,
        moduleName: 'request',
        name: 'Generic notification',
        supportCCEmails: true,
      })
      const { wrapper } = await mountEdit()
      expect(formItemLabels(wrapper)).toContain('notify_cc_user')
    })

    it('hides notify_cc_user for the technician reply notification', async () => {
      getNotificationApiMock.mockResolvedValueOnce({
        id: 1,
        moduleName: 'request',
        name: 'Notify recipients when Technician replies on the request',
        supportCCEmails: true,
      })
      const { wrapper } = await mountEdit()
      expect(formItemLabels(wrapper)).not.toContain('notify_cc_user')
    })
  })

  describe('v-model bindings', () => {
    it('ManageSubscriberForm: update:modelValue replaces notification and reaches the save payload', async () => {
      const { wrapper } = await mountEdit()
      await wrapper
        .findComponent({ name: 'ManageSubscriberForm' })
        .vm.$emit('update:modelValue', { id: 1, name: 'Test', emails: ['ops@example.com'] })
      expect(wrapper.vm.notification).toMatchObject({ emails: ['ops@example.com'] })
      await wrapper.vm.handleSave()
      expect(updateNotificationApiMock).toHaveBeenCalledWith(
        expect.objectContaining({ emails: ['ops@example.com'] })
      )
    })

    it('EmailNotificationActionInput: update:modelValue replaces notification and reaches the save payload', async () => {
      const { wrapper } = await mountEdit()
      await wrapper
        .findComponent({ name: 'EmailNotificationActionInput' })
        .vm.$emit('update:modelValue', { id: 1, name: 'Test', subject: 'Updated subject' })
      expect(wrapper.vm.notification).toMatchObject({ subject: 'Updated subject' })
      await wrapper.vm.handleSave()
      expect(updateNotificationApiMock).toHaveBeenCalledWith(
        expect.objectContaining({ subject: 'Updated subject' })
      )
    })

    it('both bindings write the same notification ref', async () => {
      const { wrapper } = await mountEdit()
      await wrapper
        .findComponent({ name: 'ManageSubscriberForm' })
        .vm.$emit('update:modelValue', { id: 1, name: 'Test', emails: ['a@b.c'] })
      expect(
        wrapper.findComponent({ name: 'EmailNotificationActionInput' }).props('modelValue')
      ).toMatchObject({ emails: ['a@b.c'] })
    })
  })
})
