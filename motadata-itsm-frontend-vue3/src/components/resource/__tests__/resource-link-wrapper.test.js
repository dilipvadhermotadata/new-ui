import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { createRouter, createMemoryHistory } from 'vue-router'

import ResourceLinkWrapper from '../resource-link-wrapper.vue'

const router = createRouter({
  history: createMemoryHistory(),
  routes: [
    { path: '/', name: 'home', component: { template: '<div />' } },
    { path: '/detail/:id', name: 'detail', component: { template: '<div />' } },
  ],
})

const mountComp = (props = {}, slots = {}) =>
  mount(ResourceLinkWrapper, {
    props: { link: { name: 'home' }, ...props },
    slots,
    global: { plugins: [router] },
  })

describe('ResourceLinkWrapper', () => {
  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders slot content', () => {
    const wrapper = mountComp({}, { default: '<span class="test">Content</span>' })
    expect(wrapper.find('.test').exists()).toBe(true)
    expect(wrapper.find('.test').text()).toBe('Content')
  })

  it('has resource-title-container class', () => {
    const wrapper = mountComp()
    expect(wrapper.find('.resource-title-container').exists()).toBe(true)
  })

  it('has tabindex 0 for accessibility', () => {
    const wrapper = mountComp()
    expect(wrapper.find('.resource-title-container').attributes('tabindex')).toBe('0')
  })

  it('has role button for accessibility', () => {
    const wrapper = mountComp()
    expect(wrapper.find('.resource-title-container').attributes('role')).toBe('button')
  })

  it('hrefLink computed resolves route href', () => {
    const wrapper = mountComp({ link: { name: 'home' } })
    const state = wrapper.vm.$.setupState
    expect(state.hrefLink).toBe('/')
  })

  it('handleClick calls router.push when link is provided', async () => {
    const pushSpy = vi.spyOn(router, 'push').mockResolvedValue(undefined)
    const wrapper = mountComp({ link: { name: 'home' } })
    await wrapper.find('.resource-title-container').trigger('click')
    expect(pushSpy).toHaveBeenCalledWith({ name: 'home' })
    pushSpy.mockRestore()
  })

  it('handleClick opens new tab when openInNewTab is true', async () => {
    const openSpy = vi.spyOn(window, 'open').mockImplementation(() => {})
    const wrapper = mountComp({ link: { name: 'home' }, openInNewTab: true })
    await wrapper.find('.resource-title-container').trigger('click')
    expect(openSpy).toHaveBeenCalledWith('/', '_blank')
    openSpy.mockRestore()
  })

  it('handleClick does not open new tab when openInNewTab is false', async () => {
    const openSpy = vi.spyOn(window, 'open').mockImplementation(() => {})
    const pushSpy = vi.spyOn(router, 'push').mockResolvedValue(undefined)
    const wrapper = mountComp({ link: { name: 'home' }, openInNewTab: false })
    await wrapper.find('.resource-title-container').trigger('click')
    expect(openSpy).not.toHaveBeenCalled()
    expect(pushSpy).toHaveBeenCalled()
    openSpy.mockRestore()
    pushSpy.mockRestore()
  })

  it('responds to enter keydown', async () => {
    const pushSpy = vi.spyOn(router, 'push').mockResolvedValue(undefined)
    const wrapper = mountComp({ link: { name: 'home' } })
    await wrapper.find('.resource-title-container').trigger('keydown.enter')
    expect(pushSpy).toHaveBeenCalled()
    pushSpy.mockRestore()
  })

  it('responds to space keydown', async () => {
    const pushSpy = vi.spyOn(router, 'push').mockResolvedValue(undefined)
    const wrapper = mountComp({ link: { name: 'home' } })
    await wrapper.find('.resource-title-container').trigger('keydown.space')
    expect(pushSpy).toHaveBeenCalled()
    pushSpy.mockRestore()
  })
})
