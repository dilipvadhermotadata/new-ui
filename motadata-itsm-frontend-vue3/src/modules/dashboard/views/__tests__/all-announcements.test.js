import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMountWithPlugins } from '@tests/helpers/mount-helper'

vi.mock('@/modules/organization/announcement-api', () => ({
  getAnnouncementForTechniciansApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
}))

vi.mock('@/components/announcement/announcement-list.vue', () => ({
  default: {
    name: 'AnnouncementList',
    template: '<div class="stub-AnnouncementList" />',
    props: ['fetchFn', 'backLink', 'showOwner'],
  },
}))

import AllAnnouncements from '../all-announcements.vue'
import { getAnnouncementForTechniciansApi } from '@/modules/organization/announcement-api'

describe('AllAnnouncements', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = shallowMountWithPlugins(AllAnnouncements)
    expect(wrapper.exists()).toBe(true)
  })

  it('renders AnnouncementList component', () => {
    const wrapper = shallowMountWithPlugins(AllAnnouncements)
    expect(wrapper.findComponent({ name: 'AnnouncementList' }).exists()).toBe(true)
  })

  it('passes back-link attribute pointing to dashboard', () => {
    const wrapper = shallowMountWithPlugins(AllAnnouncements)
    const listStub = wrapper.findComponent({ name: 'AnnouncementList' })
    // shallowMount stubs expose props as attributes
    expect(
      listStub.attributes('back-link') || JSON.stringify(listStub.props('backLink'))
    ).toContain('dashboard')
  })

  it('fetchFn delegates to getAnnouncementForTechniciansApi', async () => {
    const wrapper = shallowMountWithPlugins(AllAnnouncements)
    const fetchFn = wrapper.findComponent({ name: 'AnnouncementList' }).props('fetchFn')
    await fetchFn('arg1', 'arg2')
    expect(getAnnouncementForTechniciansApi).toHaveBeenCalledWith('arg1', 'arg2')
  })
})
