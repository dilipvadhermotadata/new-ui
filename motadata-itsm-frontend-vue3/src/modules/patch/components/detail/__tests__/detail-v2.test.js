import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { Shell, HeaderV2, PrimaryRowV2, SidebarV2 } from '@/tests/fixtures/patch-detail-v2.js'

import DetailV2 from '../detail-v2.vue'

const Tab = {
  name: 'TabBody',
  props: ['disabled', 'resourceId', 'moduleName', 'resource', 'updateApi', 'extra'],
  emits: ['refresh', 'navigate-tab', 'open-panel'],
  template: '<div class="tab" />',
}

vi.mock('@/components/detail-card/detail-v2-shell.vue', async () => ({
  default: (await import('@/tests/fixtures/patch-detail-v2.js')).Shell,
}))
vi.mock('../header-v2.vue', async () => ({
  default: (await import('@/tests/fixtures/patch-detail-v2.js')).HeaderV2,
}))
vi.mock('../primary-row-v2.vue', async () => ({
  default: (await import('@/tests/fixtures/patch-detail-v2.js')).PrimaryRowV2,
}))
vi.mock('../sidebar-v2/index.vue', async () => ({
  default: (await import('@/tests/fixtures/patch-detail-v2.js')).SidebarV2,
}))
const stubs = {}
const resource = { id: 9, name: 'KB1' }
const updateApi = vi.fn()

const mountDetail = (props = {}, slots = {}) =>
  mount(DetailV2, {
    props: { resource, moduleName: 'patch', updateApi, tabComponent: Tab, ...props },
    slots,
    global: { stubs },
  })

describe('PatchDetailV2', () => {
  it('passes the layout/tour keys and resource to the shell', () => {
    const shell = mountDetail({ allowedTabs: ['a'], activeTabKey: 'a' }).findComponent(Shell)
    expect(shell.props()).toMatchObject({
      resource,
      allowedTabs: ['a'],
      activeTabKey: 'a',
      layoutStorageKey: 'patch-detail-v2-layout',
      tourKey: 'patch',
    })
  })

  it('re-emits tab changes from the shell as update:activeTabKey', () => {
    const w = mountDetail()
    w.findComponent(Shell).vm.$emit('update:activeTabKey', 'notes')
    expect(w.emitted('update:activeTabKey')[0]).toEqual(['notes'])
  })

  it('renders the default header and forwards edit', () => {
    const w = mountDetail({ sourceView: 'release' })
    const header = w.findComponent(HeaderV2)
    expect(header.props()).toMatchObject({ resource, moduleName: 'patch', sourceView: 'release' })
    header.vm.$emit('edit')
    expect(w.emitted('edit')).toHaveLength(1)
  })

  it('lets the parent replace the header and primary row', () => {
    const w = mountDetail(
      {},
      {
        header: '<div class="custom-header" />',
        'primary-row': '<div class="custom-primary" />',
      }
    )
    expect(w.find('.custom-header').exists()).toBe(true)
    expect(w.findComponent(HeaderV2).exists()).toBe(false)
    expect(w.find('.custom-primary').exists()).toBe(true)
    expect(w.findComponent(PrimaryRowV2).exists()).toBe(false)
  })

  it('uses the default primary row with the resource', () => {
    expect(mountDetail().findComponent(PrimaryRowV2).props('resource')).toEqual(resource)
  })

  it('exposes before-title and actions slots through the header', () => {
    const w = mountDetail({}, { 'before-title': '<b class="bt" />', actions: '<b class="ac" />' })
    expect(w.find('.hdr .bt').exists()).toBe(true)
    expect(w.find('.hdr .ac').exists()).toBe(true)
  })

  it('renders tab-extra only when the parent provides it', () => {
    expect(mountDetail().find('.x').text()).toBe('')
    const w = mountDetail({}, { 'tab-extra': '<i class="extra" />' })
    expect(w.find('.x .extra').exists()).toBe(true)
  })

  describe('active tab body', () => {
    it('mounts the tab component with resource context', () => {
      const tab = mountDetail().findComponent(Tab)
      expect(tab.props()).toMatchObject({
        resourceId: 9,
        moduleName: 'patch',
        resource,
        updateApi,
      })
      expect(tab.props('disabled')).toBeFalsy()
    })

    it('is disabled when the detail is disabled', () => {
      expect(mountDetail({ disabled: true }).findComponent(Tab).props('disabled')).toBe(true)
    })

    it('is disabled when the tab props say so', () => {
      const tab = mountDetail({ tabComponentProps: { disabled: true } }).findComponent(Tab)
      expect(tab.props('disabled')).toBe(true)
    })

    it('spreads tabComponentProps onto the tab', () => {
      expect(
        mountDetail({ tabComponentProps: { extra: 'x' } })
          .findComponent(Tab)
          .props('extra')
      ).toBe('x')
    })

    it('remounts the tab when tabRenderKey changes', async () => {
      const w = mountDetail({ tabRenderKey: 0 })
      const first = w.findComponent(Tab).vm
      await w.setProps({ tabRenderKey: 1 })
      expect(w.findComponent(Tab).vm).not.toBe(first)
    })

    it('forwards refresh and navigate-tab from the tab', () => {
      const w = mountDetail()
      const tab = w.findComponent(Tab)
      tab.vm.$emit('refresh')
      tab.vm.$emit('navigate-tab', 'history')
      expect(w.emitted('refresh')).toHaveLength(1)
      expect(w.emitted('update:activeTabKey')[0]).toEqual(['history'])
    })

    it('lets the parent replace the tab content and passes the active key', () => {
      const w = mountDetail(
        { activeTabKey: 'k' },
        {
          'tab-content': `<template #tab-content="{ activeTabKey }"><i class="custom-tab">{{ activeTabKey }}</i></template>`,
        }
      )
      expect(w.find('.custom-tab').text()).toBe('k')
      expect(w.findComponent(Tab).exists()).toBe(false)
    })
  })

  describe('sidebar', () => {
    it('receives the shell layout state and resource', () => {
      expect(mountDetail({ disabled: true }).findComponent(SidebarV2).props()).toMatchObject({
        resource,
        resourceId: 9,
        disabled: true,
        updateApi,
        activePanel: 'info',
        sidebarWidth: 320,
        isResizing: false,
      })
    })

    it('forwards model updates and refresh payloads', () => {
      const w = mountDetail()
      const side = w.findComponent(SidebarV2)
      side.vm.$emit('update:model-value', { a: 1 })
      side.vm.$emit('refresh', 'sidebar')
      expect(w.emitted('update:model-value')[0]).toEqual([{ a: 1 }])
      expect(w.emitted('refresh')[0]).toEqual(['sidebar'])
    })
  })
})
