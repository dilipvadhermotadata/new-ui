import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/filters/datetime', () => ({
  default: (v) => `dt:${v}`,
}))

vi.mock('@/filters/timeago', () => ({
  default: (v) => `ago:${v}`,
}))

const mockGetRequesterGroupById = vi.fn((id) => ({ id, name: `RequesterGroup ${id}` }))
const mockGetTechnicianGroupById = vi.fn((id) => ({ id, name: `TechGroup ${id}` }))
const mockUserGroupStore = {
  getRequesterGroupById: mockGetRequesterGroupById,
  getTechnicianGroupById: mockGetTechnicianGroupById,
  init: vi.fn().mockResolvedValue(undefined),
}
vi.mock('@/state/user-group', () => ({
  useUserGroupStore: () => mockUserGroupStore,
}))

vi.mock('@/editor/rich-editor.vue', () => ({
  default: {
    name: 'FlotoRichEditor',
    props: ['modelValue', 'disabled'],
    template: '<div class="rich-editor" />',
  },
}))

const mockTechnicianFn = vi.fn((id) => ({ id, name: `Tech ${id}` }))
const mockFetchTechnicians = vi.fn()
vi.mock('@/state/technician', () => ({
  useTechnicianComputed: () => ({
    technician: { value: mockTechnicianFn },
  }),
  useTechnicianMethods: () => ({
    fetchTechnicians: mockFetchTechnicians,
  }),
  useTechnicianStore: () => ({}),
}))

import EmailNotification from '../email-notification.vue'

const defaultNotification = {
  owner: 1,
  subject: 'Test Notification',
  content: '<p>Hello</p>',
  createdAt: 1700000000,
  emails: ['user@test.com', 'other@test.com'],
  technicianGroups: [10],
  requesterGroups: [20],
  attachments: [],
}

const mountComp = (props = {}) =>
  mount(EmailNotification, {
    props: {
      notification: { ...defaultNotification },
      ...props,
    },
  })

describe('EmailNotification', () => {
  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('calls fetchTechnicians on mount', () => {
    mountComp()
    expect(mockFetchTechnicians).toHaveBeenCalled()
  })

  it('calls userGroupStore.init on mount', async () => {
    mountComp()
    await new Promise((r) => setTimeout(r, 0))
    expect(mockUserGroupStore.init).toHaveBeenCalled()
  })

  it('ownerUser computed gets technician by notification.owner', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.ownerUser).toMatchObject({ id: 1 })
  })

  it('requiredGroups maps technicianGroups correctly', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.requiredGroups[10]).toMatchObject({ name: 'TechGroup 10' })
  })

  it('requiredGroups maps requesterGroups correctly', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.requiredGroups[20]).toMatchObject({ name: 'RequesterGroup 20' })
  })

  it('requiredGroups returns empty map when no groups', () => {
    const wrapper = mountComp({
      notification: {
        ...defaultNotification,
        technicianGroups: [],
        requesterGroups: [],
      },
    })
    const state = wrapper.vm.$.setupState
    expect(Object.keys(state.requiredGroups)).toHaveLength(0)
  })

  it('requiredGroups handles missing groups gracefully', () => {
    mockGetTechnicianGroupById.mockReturnValueOnce(null)
    const wrapper = mountComp({
      notification: {
        ...defaultNotification,
        technicianGroups: [999],
        requesterGroups: [],
      },
    })
    const state = wrapper.vm.$.setupState
    expect(state.requiredGroups[999]).toBeUndefined()
  })

  it('ownerUser returns empty object when technician not found', () => {
    mockTechnicianFn.mockReturnValueOnce(null)
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.ownerUser).toEqual({})
  })

  it('requiredGroups contains both technicianGroups and requesterGroups keys', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(Object.keys(state.requiredGroups)).toContain('10')
    expect(Object.keys(state.requiredGroups)).toContain('20')
  })

  it('requiredGroups maps multiple technicianGroups', () => {
    const wrapper = mountComp({
      notification: {
        ...defaultNotification,
        technicianGroups: [10, 11, 12],
        requesterGroups: [],
      },
    })
    const state = wrapper.vm.$.setupState
    expect(Object.keys(state.requiredGroups)).toHaveLength(3)
    expect(state.requiredGroups[11]).toMatchObject({ name: 'TechGroup 11' })
    expect(state.requiredGroups[12]).toMatchObject({ name: 'TechGroup 12' })
  })

  it('requiredGroups handles undefined technicianGroups gracefully', () => {
    const wrapper = mountComp({
      notification: {
        owner: 1,
        subject: 'Test',
        content: '',
        createdAt: 0,
        emails: [],
        attachments: [],
        technicianGroups: undefined,
        requesterGroups: undefined,
      },
    })
    const state = wrapper.vm.$.setupState
    expect(Object.keys(state.requiredGroups)).toHaveLength(0)
  })

  it('renders without errors with minimal notification data', () => {
    const wrapper = mountComp({
      notification: {
        owner: 0,
        subject: '',
        content: '',
        createdAt: 0,
        emails: [],
        technicianGroups: [],
        requesterGroups: [],
        attachments: [],
      },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('ownerUser name is accessible when technician found', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.ownerUser.name).toBe('Tech 1')
  })
})
