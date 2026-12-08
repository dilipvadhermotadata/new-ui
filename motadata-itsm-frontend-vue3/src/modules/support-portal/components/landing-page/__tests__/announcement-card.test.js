import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('moment', () => {
  const momentFn = vi.fn(() => ({
    format: vi.fn((fmt) => (fmt === 'MMM' ? 'Jan' : '01')),
  }))
  momentFn.default = momentFn
  return { default: momentFn }
})

vi.mock('@components/announcement/announcement-view.vue', () => ({
  default: { name: 'AnnouncementView', template: '<div />' },
}))

const { fetchTechnicians, loggedIn } = vi.hoisted(() => ({
  fetchTechnicians: vi.fn(() => Promise.resolve([])),
  loggedIn: { value: true },
}))

vi.mock('@state/technician/helpers', () => ({
  useTechnicianComputed: () => ({
    technician: { value: (id) => (id === 1 ? { id: 1, name: 'Tech One' } : null) },
  }),
  useTechnicianMethods: () => ({ fetchTechnicians }),
}))

vi.mock('@state/auth/helpers', () => ({
  useAuthComputed: () => ({
    user: { value: { id: 10, name: 'Test User' } },
    loggedIn,
  }),
}))

vi.mock('@state/preference/helpers', () => ({
  usePreferenceComputed: () => ({
    theme: { value: 'light' },
  }),
}))

import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import AnnouncementCard from '../announcement-card.vue'

const viewAllLink = { name: 'announcements.all' }

const sampleAnnouncements = [
  { id: 1, name: 'Announcement 1', updatedAt: 1700000000000, createdBy: 1 },
  { id: 2, name: 'Announcement 2', updatedAt: 1700100000000, createdBy: 2 },
  { id: 3, name: 'Announcement 3', updatedAt: 1700200000000, createdBy: -93102 },
  { id: 4, name: 'Announcement 4', updatedAt: 1700300000000, createdBy: 1 },
  { id: 5, name: 'Announcement 5', updatedAt: 1700400000000, createdBy: 1 },
]

const stubs = {
  FlotoLink: true,
  FlotoDrawer: {
    name: 'FlotoDrawer',
    template: '<div><slot /><slot name="title" /><slot name="actions" :hide="() => {}" /></div>',
  },
  FlotoUserAvatar: true,
  AnnouncementView: true,
  MIcon: true,
  MDivider: true,
  MRow: { name: 'MRow', template: '<div><slot /></div>' },
  MCol: { name: 'MCol', template: '<div><slot /></div>' },
  MButton: true,
}

function mountComponent(props = {}) {
  return shallowMount(AnnouncementCard, {
    props: {
      announcements: sampleAnnouncements,
      viewAllLink,
      ...props,
    },
    global: { stubs },
  })
}

describe('AnnouncementCard', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    loggedIn.value = true
  })

  it('fetches technicians on mount when logged in', () => {
    mountComponent()
    expect(fetchTechnicians).toHaveBeenCalledTimes(1)
  })

  it('does not fetch technicians on mount when logged out', () => {
    loggedIn.value = false
    mountComponent()
    expect(fetchTechnicians).not.toHaveBeenCalled()
  })

  it('renders without errors', () => {
    expect(mountComponent().exists()).toBe(true)
  })

  it('component name is AnnouncementCard', () => {
    expect(mountComponent().vm.$options.name).toBe('AnnouncementCard')
  })

  it('allAnnouncements computed slices to max 4 items', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.allAnnouncements).toHaveLength(4)
  })

  it('allAnnouncements returns empty array when announcements prop is empty', () => {
    const wrapper = mountComponent({ announcements: [] })
    expect(wrapper.vm.allAnnouncements).toEqual([])
  })

  it('allAnnouncements returns empty array when announcements is non-array', () => {
    const wrapper = mountComponent({ announcements: null })
    expect(wrapper.vm.allAnnouncements).toEqual([])
  })

  it('allAnnouncements adds owner field from technician', () => {
    const wrapper = mountComponent({
      announcements: [{ id: 1, name: 'A1', updatedAt: 0, createdBy: 1 }],
    })
    const item = wrapper.vm.allAnnouncements[0]
    expect(item.owner).toEqual({ id: 1, name: 'Tech One' })
  })

  it('allAnnouncements owner is system for id -93102', () => {
    const wrapper = mountComponent({
      announcements: [{ id: 3, name: 'A3', updatedAt: 0, createdBy: -93102 }],
    })
    const item = wrapper.vm.allAnnouncements[0]
    expect(item.owner.name).toBe('system')
  })

  it('allAnnouncements owner is empty object for unknown technician', () => {
    const wrapper = mountComponent({
      announcements: [{ id: 5, name: 'A5', updatedAt: 0, createdBy: 999 }],
    })
    const item = wrapper.vm.allAnnouncements[0]
    expect(item.owner).toEqual({})
  })

  it('currentAnnouncement starts as null', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.currentAnnouncement).toBeNull()
  })

  it('viewAnnouncement sets currentAnnouncement', () => {
    const wrapper = mountComponent()
    const announcement = { id: 1, name: 'Test' }
    wrapper.vm.viewAnnouncement(announcement)
    expect(wrapper.vm.currentAnnouncement).toEqual(announcement)
  })

  it('viewAnnouncement can be called multiple times and stores last value', () => {
    const wrapper = mountComponent()
    wrapper.vm.viewAnnouncement({ id: 1 })
    wrapper.vm.viewAnnouncement({ id: 2, name: 'Second' })
    expect(wrapper.vm.currentAnnouncement).toEqual({ id: 2, name: 'Second' })
  })
})
