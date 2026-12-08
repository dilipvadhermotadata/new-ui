import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@utils/get-module-detail-link', () => ({
  getDetailLinkForModule: vi.fn((model, id, store, type) => ({
    link: { name: `${model}-detail`, params: { id } },
  })),
}))

vi.mock('@state/modulesStore', () => ({
  useModulesStore: () => ({}),
}))

import NotificationTitle from '../notification-title.vue'

describe('NotificationTitle', () => {
  it('renders without errors', () => {
    const wrapper = mount(NotificationTitle, {
      props: { text: 'Simple notification', links: [] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders plain text when no links', () => {
    const wrapper = mount(NotificationTitle, {
      props: { text: 'A plain notification message', links: [] },
    })
    expect(wrapper.text()).toContain('A plain notification message')
  })

  it('notificationParts returns single part with text when no links', () => {
    const wrapper = mount(NotificationTitle, {
      props: { text: 'No links here', links: [] },
    })
    const state = wrapper.vm.$.setupState
    expect(state.notificationParts).toEqual([{ text: 'No links here' }])
  })

  it('notificationParts splits text by linked items', () => {
    const wrapper = mount(NotificationTitle, {
      props: {
        text: 'Ticket #123 was updated',
        links: [{ text: 'Ticket #123', model: 'request', id: 123, type: 'detail' }],
      },
    })
    const state = wrapper.vm.$.setupState
    expect(state.notificationParts.length).toBeGreaterThan(1)
    const linkPart = state.notificationParts.find((p) => p.text === 'Ticket #123')
    expect(linkPart).toBeTruthy()
    expect(linkPart.link).toBeTruthy()
  })

  it('renders FlotoLink for parts with link', () => {
    const FlotoLinkStub = {
      name: 'FlotoLink',
      props: ['to'],
      template: '<a><slot /></a>',
    }
    const wrapper = mount(NotificationTitle, {
      props: {
        text: 'See Ticket #5',
        links: [{ text: 'Ticket #5', model: 'request', id: 5, type: 'detail' }],
      },
      global: {
        stubs: {
          FlotoLink: FlotoLinkStub,
        },
      },
    })
    expect(wrapper.findComponent({ name: 'FlotoLink' }).exists()).toBe(true)
  })

  it('renders plain text for non-linked parts', () => {
    const wrapper = mount(NotificationTitle, {
      props: {
        text: 'See Ticket #5 for details',
        links: [{ text: 'Ticket #5', model: 'request', id: 5, type: 'detail' }],
      },
    })
    expect(wrapper.text()).toContain('for details')
  })

  it('links the record reference when the same id also appears in quoted subject text', () => {
    const wrapper = mount(NotificationTitle, {
      props: {
        text: "Your approval 'Approval Required for - INC-1 ' on Request INC-1 is rejected",
        links: [{ text: 'INC-1', model: 'request', id: 1, type: 'detail' }],
      },
    })
    const parts = wrapper.vm.$.setupState.notificationParts
    const linkIndex = parts.findIndex((p) => p.link)
    expect(parts.filter((p) => p.link)).toHaveLength(1)
    expect(parts[linkIndex - 1].text).toContain("' on Request")
    expect(parts[linkIndex + 1].text).toContain('is rejected')
  })

  it('links both occurrences when the backend sends the same id twice', () => {
    const wrapper = mount(NotificationTitle, {
      props: {
        text: "Your approval 'Approval Required for - INC-1 ' on Request INC-1 is rejected",
        links: [
          { text: 'INC-1', model: 'request', id: 1, type: 'detail' },
          { text: 'INC-1', model: 'request', id: 1, type: 'detail' },
        ],
      },
    })
    const parts = wrapper.vm.$.setupState.notificationParts
    expect(parts.filter((p) => p.link)).toHaveLength(2)
  })

  it('does not link a longer id that starts with the link text', () => {
    const wrapper = mount(NotificationTitle, {
      props: {
        text: 'Request INC-10 linked to INC-1',
        links: [{ text: 'INC-1', model: 'request', id: 1, type: 'detail' }],
      },
    })
    const parts = wrapper.vm.$.setupState.notificationParts
    const linkIndex = parts.findIndex((p) => p.link)
    expect(parts.filter((p) => p.link)).toHaveLength(1)
    expect(parts[linkIndex - 1].text).toContain('Request INC-10 linked to')
    expect(parts.some((p) => p.text.trim() === '0')).toBe(false)
  })
})
