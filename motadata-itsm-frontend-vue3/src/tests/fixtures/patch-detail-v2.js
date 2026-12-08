import { h } from 'vue'
import { vi } from 'vitest'

// Render every shell slot so the wiring DetailV2 does is observable.
export const Shell = {
  name: 'DetailV2Shell',
  props: ['resource', 'allowedTabs', 'activeTabKey', 'layoutStorageKey', 'tourKey'],
  emits: ['update:activeTabKey'],
  setup(_, { slots }) {
    return () =>
      h('div', { class: 'shell' }, [
        h('div', { class: 'h' }, slots.header?.()),
        h('div', { class: 'p' }, slots['primary-row']?.()),
        h('div', { class: 'x' }, slots['tab-extra']?.({ foo: 1 })),
        h('div', { class: 't' }, slots['tab-content']?.({ setActivePanel: vi.fn() })),
        h(
          'div',
          { class: 's' },
          slots.sidebar?.({
            activePanel: 'info',
            setActivePanel: vi.fn(),
            sidebarWidth: 320,
            isResizing: false,
          })
        ),
      ])
  },
}
export const HeaderV2 = {
  name: 'HeaderV2',
  props: ['resource', 'moduleName', 'sourceView'],
  emits: ['edit'],
  template: '<div class="hdr"><slot name="before-title" /><slot name="actions" /></div>',
}
export const PrimaryRowV2 = {
  name: 'PrimaryRowV2',
  props: ['resource'],
  template: '<div class="prim" />',
}
export const SidebarV2 = {
  name: 'SidebarV2',
  props: [
    'resource',
    'resourceId',
    'disabled',
    'updateApi',
    'activePanel',
    'sidebarWidth',
    'isResizing',
  ],
  emits: ['update:model-value', 'panel-change', 'refresh'],
  template: '<div class="side" />',
}
