import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { createRouter, createMemoryHistory } from 'vue-router'
import { createI18n } from 'vue-i18n'

vi.mock('@state/technician/helpers', () => ({
  useTechnicianComputed: () => ({
    technician: { value: (id) => ({ id, name: `User ${id}` }) },
  }),
}))

vi.mock('@utils/date', () => ({
  formatDateTime: (v) => `date:${v}`,
}))

vi.mock('@/filters/datetime', () => ({ default: (v) => `dt:${v}` }))

import ResourceListTitle from '../resource-list-title.vue'

const router = createRouter({
  history: createMemoryHistory(),
  routes: [{ path: '/', component: { template: '<div />' } }],
})

const i18n = createI18n({
  legacy: false,
  locale: 'en',
  messages: { en: {} },
  missingWarn: false,
  fallbackWarn: false,
})

const mountComp = (props = {}) =>
  mount(ResourceListTitle, {
    props: { subject: 'Test Subject', ...props },
    global: { plugins: [router, i18n] },
  })

describe('ResourceListTitle', () => {
  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders subject text', () => {
    const wrapper = mountComp({ subject: 'Ticket #123' })
    expect(wrapper.text()).toContain('Ticket #123')
  })

  it('renders name pill when name is provided', () => {
    const wrapper = mountComp({ name: 'REQ-001' })
    expect(wrapper.find('.resource-name-pill').text()).toBe('REQ-001')
  })

  it('does not render name pill when name is empty', () => {
    const wrapper = mountComp({ name: '' })
    expect(wrapper.find('.resource-name-pill').exists()).toBe(false)
  })

  it('renders archived text when markResourceArchived is true', () => {
    const wrapper = mountComp({ markResourceArchived: true })
    expect(wrapper.text()).toContain('archived')
  })

  it('ownerName returns requesterName when provided', () => {
    const wrapper = mountComp({ requesterName: 'John Doe' })
    const state = wrapper.vm.$.setupState
    expect(state.ownerName).toBe('John Doe')
  })

  it('ownerName falls back to requesterEmail', () => {
    const wrapper = mountComp({ requesterEmail: 'john@example.com' })
    const state = wrapper.vm.$.setupState
    expect(state.ownerName).toBe('john@example.com')
  })

  it('ownerName uses technician store for userId', () => {
    const wrapper = mountComp({ userId: 5 })
    const state = wrapper.vm.$.setupState
    expect(state.ownerName).toBe('User 5')
  })

  it('onPillClick does nothing when no link', async () => {
    const pushSpy = vi.spyOn(router, 'push')
    const wrapper = mountComp({ name: 'REQ-001' })
    const state = wrapper.vm.$.setupState
    state.onPillClick({})
    expect(pushSpy).not.toHaveBeenCalled()
    pushSpy.mockRestore()
  })

  it('onPillClick calls router.push when link provided', async () => {
    const pushSpy = vi.spyOn(router, 'push').mockResolvedValue(undefined)
    const wrapper = mountComp({
      name: 'REQ-001',
      link: { name: 'request-detail', params: { id: 1 } },
    })
    const state = wrapper.vm.$.setupState
    state.onPillClick({})
    expect(pushSpy).toHaveBeenCalled()
    pushSpy.mockRestore()
  })

  it('onPillClick does nothing when view is split', async () => {
    const pushSpy = vi.spyOn(router, 'push')
    const wrapper = mountComp({
      name: 'REQ-001',
      link: { name: 'request-detail', params: { id: 1 } },
      view: 'split',
    })
    const state = wrapper.vm.$.setupState
    state.onPillClick({})
    expect(pushSpy).not.toHaveBeenCalled()
    pushSpy.mockRestore()
  })

  it('onPillClick does nothing when internalLink is false even with a link', async () => {
    const pushSpy = vi.spyOn(router, 'push')
    const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null)
    const wrapper = mountComp({
      name: 'EP-1',
      link: { name: 'computer-view', params: { id: 1 } },
      openInNewTab: true,
      internalLink: false,
    })
    const state = wrapper.vm.$.setupState
    state.onPillClick({})
    expect(pushSpy).not.toHaveBeenCalled()
    expect(openSpy).not.toHaveBeenCalled()
    pushSpy.mockRestore()
    openSpy.mockRestore()
  })

  it('onPillClick opens a new tab when openInNewTab and internalLink are true', async () => {
    const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null)
    const wrapper = mountComp({
      name: 'EP-1',
      link: { path: '/' },
      openInNewTab: true,
    })
    const state = wrapper.vm.$.setupState
    state.onPillClick({})
    expect(openSpy).toHaveBeenCalledWith('/', '_blank')
    openSpy.mockRestore()
  })

  it('does not apply cursor-pointer to the pill when internalLink is false', () => {
    const wrapper = mountComp({
      name: 'EP-1',
      link: { name: 'computer-view', params: { id: 1 } },
      internalLink: false,
    })
    expect(wrapper.find('.resource-name-pill').classes()).not.toContain('cursor-pointer')
  })
})
