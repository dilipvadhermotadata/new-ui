import { vi, describe, it, expect } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('moment', () => {
  const m = vi.fn(() => ({
    subtract: vi.fn().mockReturnThis(),
    startOf: vi.fn().mockReturnThis(),
    unix: vi.fn(() => 1000),
  }))
  m.fn = {}
  return { default: m }
})

vi.mock('@/filters', () => ({
  useFilters: () => ({
    datetime: vi.fn((v) => String(v)),
  }),
}))

vi.mock('@/constants', () => ({
  default: {
    CUSTOM_SSO_PROGRESS_DATA: 'custom_sso_progress_data',
  },
}))

vi.mock('@/modules/it-infrastructure/api/custom-sso-user-sync-api', () => ({
  getCusotmSsoUserSyncHistoryApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
}))

vi.mock('../import-users-progress-drawer.vue', () => ({
  default: { name: 'ImportUserProgressDrawer', template: '<div />' },
}))

import { shallowMount, mount as fullMount } from '@vue/test-utils'
import { slotStubs, scopedStub } from '../../../__tests__/slot-stubs'
import CustomSsoUserSyncHistoryDrawer from '../custom-sso-user-sync-history-drawer.vue'
import { getCusotmSsoUserSyncHistoryApi } from '@/modules/it-infrastructure/api/custom-sso-user-sync-api'

const defaultProps = {
  resourceId: 5,
}

describe('CustomSsoUserSyncHistoryDrawer', () => {
  it('renders without errors', () => {
    const wrapper = shallowMount(CustomSsoUserSyncHistoryDrawer, { props: defaultProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('triggerDrawer opens the drawer after timeout', () => {
    vi.useFakeTimers()
    const wrapper = shallowMount(CustomSsoUserSyncHistoryDrawer, { props: defaultProps })
    expect(wrapper.vm.isDrawerOpen).toBe(false)
    wrapper.vm.triggerDrawer()
    vi.advanceTimersByTime(200)
    expect(wrapper.vm.isDrawerOpen).toBe(true)
    vi.useRealTimers()
  })

  it('handleHide closes the drawer after timeout', () => {
    vi.useFakeTimers()
    const wrapper = shallowMount(CustomSsoUserSyncHistoryDrawer, { props: defaultProps })
    wrapper.vm.isDrawerOpen = true
    wrapper.vm.handleHide()
    vi.advanceTimersByTime(500)
    expect(wrapper.vm.isDrawerOpen).toBe(false)
    vi.useRealTimers()
  })

  it('fetchFn calls getCusotmSsoUserSyncHistoryApi with resourceId', async () => {
    const wrapper = shallowMount(CustomSsoUserSyncHistoryDrawer, { props: defaultProps })
    await wrapper.vm.fetchFn(10, 0)
    expect(getCusotmSsoUserSyncHistoryApi).toHaveBeenCalledWith(5, 10, 0)
  })

  it('tableColumns contains expected keys', () => {
    const wrapper = shallowMount(CustomSsoUserSyncHistoryDrawer, { props: defaultProps })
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
      fullMount(CustomSsoUserSyncHistoryDrawer, {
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
      expect(wrapper.text()).toContain('1700000000')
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
      expect(getCusotmSsoUserSyncHistoryApi).toHaveBeenCalledWith(7, 10, 5)
    })
  })
})
