import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))

vi.mock('@constants', () => ({
  default: {
    LDAP_PROGRESS_DATA: 'ldapProgressData',
  },
}))

vi.mock('@/filters', () => ({
  useFilters: vi.fn(() => ({
    datetime: vi.fn((v) => (v ? new Date(v).toISOString() : '---')),
  })),
}))

vi.mock('../../api/ldap-configurations-api', () => ({
  getLdapHistoryApi: vi.fn().mockResolvedValue({
    items: [
      {
        id: 1,
        createdTime: 1700000000000,
        totalFetchedUsers: 10,
        totalCreatedUsers: 5,
        totalFailedUsers: 1,
        totalDeletedUsers: 0,
        totalUnblockUsers: 0,
        totalUpdatedUsers: 4,
      },
    ],
    total: 1,
  }),
}))

vi.mock('./import-users-progress-drawer.vue', () => ({
  default: {
    name: 'ImportUserProgressDrawer',
    template: '<div />',
    props: ['moduleName', 'resource', 'users', 'userType'],
  },
}))

import { shallowMount, mount as fullMount } from '@vue/test-utils'
import { slotStubs, scopedStub } from '../../__tests__/slot-stubs'
import { createPinia, setActivePinia } from 'pinia'
import { getLdapHistoryApi } from '../../api/ldap-configurations-api'
import LdapHistoryDrawer from '../ldap-history-drawer.vue'

describe('LdapHistoryDrawer', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(LdapHistoryDrawer, {
      props: { resourceId: 1 },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('triggerDrawer opens the drawer after 100ms timeout', async () => {
    const wrapper = shallowMount(LdapHistoryDrawer, {
      props: { resourceId: 1 },
    })
    expect(wrapper.vm.isDrawerOpen).toBe(false)
    wrapper.vm.triggerDrawer()
    vi.advanceTimersByTime(100)
    expect(wrapper.vm.isDrawerOpen).toBe(true)
  })

  it('handleHide closes the drawer after 400ms timeout', async () => {
    const wrapper = shallowMount(LdapHistoryDrawer, {
      props: { resourceId: 1 },
    })
    wrapper.vm.isDrawerOpen = true
    wrapper.vm.handleHide()
    vi.advanceTimersByTime(400)
    expect(wrapper.vm.isDrawerOpen).toBe(false)
  })

  it('fetchFn calls getLdapHistoryApi with resourceId, limit, and offset', async () => {
    const wrapper = shallowMount(LdapHistoryDrawer, {
      props: { resourceId: 7 },
    })
    await wrapper.vm.fetchFn(10, 0)
    expect(getLdapHistoryApi).toHaveBeenCalledWith(7, 10, 0)
  })

  it('tableColumns contains expected column keys', () => {
    const wrapper = shallowMount(LdapHistoryDrawer, {
      props: { resourceId: 1 },
    })
    const keys = wrapper.vm.tableColumns.map((c) => c.key)
    expect(keys).toContain('createdTime')
    expect(keys).toContain('totalFetchedUsers')
    expect(keys).toContain('totalCreatedUsers')
    expect(keys).toContain('totalFailedUsers')
    expect(keys).toContain('totalDeletedUsers')
    expect(keys).toContain('totalUnblockUsers')
    expect(keys).toContain('totalUpdatedUsers')
  })

  describe('rendered history table', () => {
    const mountWith = (item) =>
      fullMount(LdapHistoryDrawer, {
        props: { resourceId: 7 },
        global: {
          stubs: {
            ...slotStubs([
              'FlotoAnchorLink',
              'MTooltip',
              'MButton',
              'MIcon',
              'FlotoDrawer',
              'ImportUserProgressDrawer',
              'ImportUsersProgressDrawer',
            ]),
            FlotoCrudContainer: scopedStub('FlotoCrudContainer', { item }),
          },
        },
      })

    it('renders a populated row with progress drawers for non-zero counts', () => {
      const wrapper = mountWith({
        ssoProvider: 'okta',
        createdTime: 1700000000,
        totalFetchedUsers: 10,
        totalCreatedUsers: 4,
        totalFailedUsers: 3,
        totalDeletedUsers: 2,
        totalUnblockUsers: 1,
        totalUpdatedUsers: 5,
      })
      const drawers = wrapper.findAllComponents({ name: 'ImportUserProgressDrawer' })
      expect(
        drawers.length + wrapper.findAllComponents({ name: 'ImportUsersProgressDrawer' }).length
      ).toBeGreaterThanOrEqual(4)
      expect(wrapper.text()).toContain('1970')
      expect(wrapper.text()).toContain('10')
      expect(wrapper.text()).toContain('5')
    })

    it('renders dashes and no progress drawers for empty counts', () => {
      const wrapper = mountWith({ ssoProvider: '' })
      expect(wrapper.text().match(/---/g).length).toBeGreaterThanOrEqual(6)
      expect(wrapper.findAllComponents({ name: 'ImportUserProgressDrawer' })).toHaveLength(0)
    })

    it('opens on click and hides on drawer hide', async () => {
      vi.useFakeTimers()
      const wrapper = mountWith({})
      await wrapper.findComponent({ name: 'FlotoAnchorLink' }).vm.$emit('click')
      vi.advanceTimersByTime(100)
      expect(wrapper.vm.$.setupState.isDrawerOpen).toBe(true)
      await wrapper.findComponent({ name: 'FlotoDrawer' }).vm.$emit('hide')
      vi.advanceTimersByTime(400)
      vi.useRealTimers()
      expect(wrapper.vm.$.setupState.isDrawerOpen).toBe(false)
    })

    it('fetches history for the resource', async () => {
      const wrapper = mountWith({})
      await wrapper.vm.$.setupState.fetchFn(10, 5)
      expect(getLdapHistoryApi).toHaveBeenCalledWith(7, 10, 5)
    })
  })
})
