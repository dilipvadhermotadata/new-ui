import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'

const getGlobalUserApi = vi.fn()

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/modules/users/users-api', () => ({
  getGlobalUserApi: (...args) => getGlobalUserApi(...args),
}))

import ContactInfoCard from '../contact-info-card.vue'
import constants from '@/constants'

const CACHED = { name: 'Ada Lovelace', email: 'ada@example.com' }
const FULL = {
  name: 'Ada Lovelace',
  email: 'ada@example.com',
  userLogOnName: 'ada',
  departmentId: 7,
  contactNo: '555-0100',
}

// The global stub drops the scoped slot's props, which is exactly what this
// card reads — render the slot with the drawer's own contract instead.
const openSpy = vi.fn()
let cachedUser = CACHED
const FlotoUserDrawer = {
  name: 'FlotoUserDrawer',
  props: ['userId', 'disabled'],
  setup: () => ({ open: openSpy, mainUser: cachedUser }),
  template: '<div class="stub-drawer"><slot :open="open" :main-user="mainUser" /></div>',
}

const mountCard = (props = {}) =>
  mount(ContactInfoCard, {
    props: { userId: 42, ...props },
    global: { stubs: { FlotoUserDrawer } },
  })

const flush = async () => {
  await nextTick()
  await nextTick()
}

describe('ContactInfoCard', () => {
  beforeEach(() => {
    getGlobalUserApi.mockReset()
    getGlobalUserApi.mockResolvedValue(FULL)
    openSpy.mockClear()
    cachedUser = CACHED
  })

  afterEach(() => vi.restoreAllMocks())

  describe('fetching the full record', () => {
    it('asks for the user on mount, including archived ones', () => {
      mountCard()
      expect(getGlobalUserApi).toHaveBeenCalledWith(42, { archived: true })
    })

    // The card is rendered for Created By / Last Updated By, where the actor is
    // often the system itself — there is no user record behind those ids.
    it('skips the fetch for the synthetic system and guest users', () => {
      mountCard({ userId: constants.SYSTEM_USER_ID })
      mountCard({ userId: constants.GUEST_USER_ID })
      expect(getGlobalUserApi).not.toHaveBeenCalled()
    })

    it('skips the fetch when no user is set', () => {
      mountCard({ userId: undefined })
      expect(getGlobalUserApi).not.toHaveBeenCalled()
    })

    it('refetches when the card is pointed at a different user', async () => {
      const wrapper = mountCard()
      await wrapper.setProps({ userId: 43 })
      expect(getGlobalUserApi).toHaveBeenLastCalledWith(43, { archived: true })
    })
  })

  describe('rendering', () => {
    it('fills department and contact no. from the fetched record', async () => {
      const wrapper = mountCard()
      await flush()
      expect(wrapper.text()).toContain('555-0100')
      expect(wrapper.text()).toContain('ada')
      expect(
        wrapper.findComponent({ name: 'FlotoDepartmentPicker' }).attributes('model-value')
      ).toBe('7')
    })

    // Before the request lands — and for a synthetic user, where it never runs —
    // the drawer's cached name/email still has to render.
    it('falls back to the drawer cache until the fetch resolves', () => {
      const wrapper = mountCard()
      expect(wrapper.text()).toContain('Ada Lovelace')
      expect(wrapper.text()).toContain('ada@example.com')
    })

    it('shows placeholders for details the record does not carry', async () => {
      getGlobalUserApi.mockResolvedValue({ name: 'Ada Lovelace' })
      const wrapper = mountCard()
      await flush()
      expect(wrapper.text()).toContain('---')
    })

    it('renders the optional heading only when one is given', () => {
      expect(mountCard().find('.cic-label').exists()).toBe(false)
      expect(mountCard({ label: 'Requester' }).find('.cic-label').text()).toBe('Requester')
    })

    it('renders the empty state instead of the drawer when no user is set', () => {
      const wrapper = mountCard({ userId: undefined })
      expect(wrapper.findComponent({ name: 'FlotoNoData' }).exists()).toBe(true)
      expect(wrapper.find('.stub-drawer').exists()).toBe(false)
    })

    it('names the user by email when no name is known', async () => {
      cachedUser = {}
      getGlobalUserApi.mockResolvedValue({ email: 'ada@example.com', userLogOnName: 'ada' })
      const wrapper = mountCard()
      await flush()
      expect(wrapper.find('.cic-name').text()).toBe('ada@example.com')
    })

    it('falls back to the logon name when neither name nor email is known', async () => {
      cachedUser = {}
      getGlobalUserApi.mockResolvedValue({ userLogOnName: 'ada' })
      const wrapper = mountCard()
      await flush()
      expect(wrapper.find('.cic-name').text()).toBe('ada')
    })

    it('opens the user drawer from the footer action', async () => {
      const wrapper = mountCard()
      await wrapper.find('.cic-more-btn').trigger('click')
      expect(openSpy).toHaveBeenCalled()
    })

    it('passes the read-only flag through to the drawer', () => {
      const wrapper = mountCard({ disabled: true })
      expect(wrapper.findComponent({ name: 'FlotoUserDrawer' }).props('disabled')).toBe(true)
    })
  })

  describe('races and failures', () => {
    // Switching users faster than the network responds must not paint the old
    // user's department onto the new one.
    it('drops a response that arrives after the card moved to another user', async () => {
      let resolveFirst
      getGlobalUserApi.mockImplementationOnce(
        () => new Promise((resolve) => (resolveFirst = resolve))
      )
      getGlobalUserApi.mockResolvedValueOnce({ ...FULL, contactNo: '555-0200' })

      const wrapper = mountCard()
      await wrapper.setProps({ userId: 43 })
      await flush()
      resolveFirst({ ...FULL, contactNo: '555-0100' })
      await flush()

      expect(wrapper.text()).toContain('555-0200')
      expect(wrapper.text()).not.toContain('555-0100')
    })

    it('clears the previous user details the moment the id changes', async () => {
      const wrapper = mountCard()
      await flush()
      expect(wrapper.text()).toContain('555-0100')

      getGlobalUserApi.mockImplementation(() => new Promise(() => {}))
      await wrapper.setProps({ userId: 43 })
      expect(wrapper.text()).not.toContain('555-0100')
    })

    // Non-fatal by design: a failed lookup must leave the card readable rather
    // than blowing up the sidebar around it.
    it('keeps rendering the cached identity when the lookup fails', async () => {
      const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
      getGlobalUserApi.mockRejectedValue(new Error('403'))
      const wrapper = mountCard()
      await flush()
      expect(wrapper.find('.cic-name').text()).toBe('Ada Lovelace')
      expect(consoleError).toHaveBeenCalled()
    })

    it('treats an empty response as no extra detail', async () => {
      getGlobalUserApi.mockResolvedValue(null)
      const wrapper = mountCard()
      await flush()
      expect(wrapper.find('.cic-name').text()).toBe('Ada Lovelace')
    })
  })
})
