import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k }),
}))

vi.mock('@/state/technician/helpers', () => ({
  useTechnicianComputed: () => ({
    technician: { value: (id) => ({ id, name: `Tech ${id}` }) },
  }),
}))

vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({ isRtl: false }),
}))

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({ chatEnabled: false }),
}))

vi.mock('@/utils/date', () => ({
  formatDateTime: (v) => `date:${v}`,
}))

vi.mock('../banner.svg', () => ({
  default: { name: 'Banner', template: '<svg class="banner" />' },
}))

vi.mock('../announcement-view.vue', () => ({
  default: {
    name: 'AnnouncementView',
    props: ['announcement'],
    template: '<div class="announcement-view">{{ announcement.name }}</div>',
  },
}))

import AnnouncementBanner from '../announcement-banner.vue'

const announcements = [
  { id: 1, name: 'New Feature', createdBy: 1, updatedAt: '2025-01-01' },
  { id: 2, name: 'Maintenance', createdBy: -93102, updatedAt: '2025-01-02' },
]

describe('AnnouncementBanner', () => {
  it('renders nothing when no announcements', () => {
    const wrapper = mount(AnnouncementBanner, {
      props: { announcements: [], viewAllLink: {} },
    })
    expect(wrapper.find('.announcement-container').exists()).toBe(false)
  })

  it('renders announcement container when announcements exist', () => {
    const wrapper = mount(AnnouncementBanner, {
      props: { announcements, viewAllLink: {} },
    })
    expect(wrapper.find('.announcement-container').exists()).toBe(true)
  })

  it('allAnnouncements slices to max 3', () => {
    const many = Array.from({ length: 5 }, (_, i) => ({
      id: i + 1, name: `A${i + 1}`, createdBy: i + 1, updatedAt: '2025-01-01',
    }))
    const wrapper = mount(AnnouncementBanner, {
      props: { announcements: many, viewAllLink: {} },
    })
    const state = wrapper.vm.$.setupState
    expect(state.allAnnouncements.length).toBe(3)
  })

  it('owner returns system name for createdBy -93102', () => {
    const wrapper = mount(AnnouncementBanner, {
      props: { announcements, viewAllLink: {} },
    })
    const state = wrapper.vm.$.setupState
    expect(state.owner(-93102)).toMatchObject({ name: 'system' })
  })

  it('owner returns technician for other ids', () => {
    const wrapper = mount(AnnouncementBanner, {
      props: { announcements, viewAllLink: {} },
    })
    const state = wrapper.vm.$.setupState
    expect(state.owner(5)).toMatchObject({ id: 5, name: 'Tech 5' })
  })

  it('viewAnnouncement sets currentAnnouncement', async () => {
    const wrapper = mount(AnnouncementBanner, {
      props: { announcements, viewAllLink: {} },
    })
    const state = wrapper.vm.$.setupState
    state.viewAnnouncement(announcements[0])
    await wrapper.vm.$nextTick()
    expect(state.currentAnnouncement).toMatchObject({ id: 1 })
  })

  it('allAnnouncements maps owner from technician store', () => {
    const wrapper = mount(AnnouncementBanner, {
      props: { announcements, viewAllLink: {} },
    })
    const state = wrapper.vm.$.setupState
    const a = state.allAnnouncements.find((x) => x.id === 1)
    expect(a.owner).toMatchObject({ id: 1, name: 'Tech 1' })
  })
})
