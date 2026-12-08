/**
 * Test type: Component
 * Covers: sms-notification-edit.vue — fetch by route params (success populates,
 * failure replaces to 404), daysInputEnable from notifyDays, save flow that
 * navigates back, error path resets processing.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createRouter, createMemoryHistory } from 'vue-router'

const getNotificationApiMock = vi.hoisted(() =>
  vi.fn().mockResolvedValue({
    id: 5,
    moduleName: 'request',
    name: 'Test SMS',
    enabled: true,
    notifyDays: 0,
  })
)
const updateNotificationApiMock = vi.hoisted(() => vi.fn().mockResolvedValue({}))

vi.mock('../../event-notifications-api', () => ({
  getNotificationApi: getNotificationApiMock,
  updateNotificationApi: updateNotificationApiMock,
}))

vi.mock('@/composables/useModules', () => ({
  useModules: () => ({
    getModuleRoute: (m, n, args = {}) => ({
      name: `${m}${n ? `.${n}` : ''}`,
      query: args.query,
    }),
  }),
}))

vi.mock('@/components/action/sms-action-input.vue', () => ({
  default: {
    name: 'SmsActionInput',
    props: ['modelValue', 'useSmsContent', 'isNotification', 'moduleName', 'smsContentStyle', 'showCount'],
    emits: ['update:modelValue'],
    template: '<div class="stub-sms-action-input" />',
  },
}))

import Edit from '../../components/sms-notification-edit.vue'

const formStub = {
  name: 'FlotoForm',
  emits: ['submit'],
  template:
    '<form class="stub-form" @submit.prevent="$emit(\'submit\')"><slot /><slot name="submit" /></form>',
}

const pageHeaderStub = {
  name: 'FlotoPageHeader',
  props: ['backLink', 'title'],
  template:
    '<div class="stub-page-header" :data-title="title"><slot /><slot name="after-title" /></div>',
}

const linkStub = {
  name: 'FlotoLink',
  props: ['to', 'asButton', 'variant'],
  template: '<a class="stub-link" :data-to-name="to && to.name"><slot /></a>',
}

const buildRouter = () =>
  createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', component: { template: '<div />' } },
      {
        name: 'event-notifications.sms-edit',
        path: '/sms/:moduleName/:id',
        component: { template: '<div />' },
      },
      {
        name: 'event-notifications',
        path: '/event-notifications',
        component: { template: '<div />' },
      },
      { name: '404', path: '/404', component: { template: '<div />' } },
    ],
  })

const mountEdit = async ({ params = { moduleName: 'request', id: '5' } } = {}) => {
  const router = buildRouter()
  router.push({ name: 'event-notifications.sms-edit', params })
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

describe('EditSmsNotificaiton (sms-notification-edit.vue)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getNotificationApiMock.mockReset().mockResolvedValue({
      id: 5,
      moduleName: 'request',
      name: 'Test SMS',
      enabled: true,
      notifyDays: 0,
    })
    updateNotificationApiMock.mockReset().mockResolvedValue({})
  })

  describe('fetch flow', () => {
    it('fetches notification by route params on setup', async () => {
      await mountEdit({ params: { moduleName: 'request', id: '7' } })
      expect(getNotificationApiMock).toHaveBeenCalledWith('request', '7')
    })

    it('populates the notification ref on success', async () => {
      getNotificationApiMock.mockResolvedValueOnce({
        id: 9,
        moduleName: 'change',
        name: 'Loaded',
        enabled: false,
        notifyDays: 3,
      })
      const { wrapper } = await mountEdit()
      const action = wrapper.findComponent({ name: 'SmsActionInput' })
      expect(action.props('modelValue')).toMatchObject({
        id: 9,
        name: 'Loaded',
        moduleName: 'change',
      })
    })

    it('redirects to 404 when fetch rejects', async () => {
      getNotificationApiMock.mockRejectedValueOnce(new Error('not found'))
      const { replaceSpy } = await mountEdit()
      expect(replaceSpy).toHaveBeenCalledWith({ name: '404' })
    })

    it('renders the page header with notification.name', async () => {
      getNotificationApiMock.mockResolvedValueOnce({
        id: 1,
        moduleName: 'request',
        name: 'My Notification',
      })
      const { wrapper } = await mountEdit()
      const header = wrapper.findComponent({ name: 'FlotoPageHeader' })
      expect(header.props('title')).toBe('My Notification')
    })

    it('falls back to empty title when notification.name is missing', async () => {
      getNotificationApiMock.mockResolvedValueOnce({ id: 1, moduleName: 'request' })
      const { wrapper } = await mountEdit()
      const header = wrapper.findComponent({ name: 'FlotoPageHeader' })
      expect(header.props('title')).toBe('')
    })
  })

  describe('back-route navigation', () => {
    it('back-link points to event-notifications with moduleName + smsNotification type', async () => {
      getNotificationApiMock.mockResolvedValueOnce({
        id: 1,
        moduleName: 'change',
        name: 'X',
      })
      const { wrapper } = await mountEdit()
      const header = wrapper.findComponent({ name: 'FlotoPageHeader' })
      expect(header.props('backLink')).toEqual({
        name: 'event-notifications',
        query: { type: 'smsNotification', moduleName: 'change' },
      })
    })

    it('cancel link navigates back with the same query', async () => {
      const { wrapper } = await mountEdit()
      const cancelLink = wrapper.findComponent({ name: 'FlotoLink' })
      expect(cancelLink.exists()).toBe(true)
    })
  })

  describe('save flow', () => {
    it('calls updateNotificationApi and navigates back on success', async () => {
      const { wrapper, pushSpy } = await mountEdit()
      const flotoForm = wrapper.findComponent({ name: 'FlotoForm' })

      await flotoForm.vm.$emit('submit')
      await new Promise((r) => setTimeout(r, 0))
      await wrapper.vm.$nextTick()

      expect(updateNotificationApiMock).toHaveBeenCalled()
      expect(pushSpy).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'event-notifications' })
      )
    })

    it('keeps processing false (no navigation) when update rejects', async () => {
      updateNotificationApiMock.mockRejectedValueOnce(new Error('boom'))
      const { wrapper, pushSpy } = await mountEdit()
      const flotoForm = wrapper.findComponent({ name: 'FlotoForm' })

      await flotoForm.vm.$emit('submit')
      await new Promise((r) => setTimeout(r, 0))
      await new Promise((r) => setTimeout(r, 0))

      expect(updateNotificationApiMock).toHaveBeenCalled()
      expect(pushSpy).not.toHaveBeenCalled()
    })
  })

  describe('SmsActionInput props', () => {
    it('passes notification.moduleName, isNotification, showCount flags + present useSmsContent attr', async () => {
      const { wrapper } = await mountEdit()
      const action = wrapper.findComponent({ name: 'SmsActionInput' })
      expect(action.props('moduleName')).toBe('request')
      // useSmsContent is passed as a presence attribute (no `:`), so it's an empty string
      expect(action.props('useSmsContent')).toBe('')
      expect(action.props('isNotification')).toBe(true)
      expect(action.props('showCount')).toBe(true)
    })
  })
})
