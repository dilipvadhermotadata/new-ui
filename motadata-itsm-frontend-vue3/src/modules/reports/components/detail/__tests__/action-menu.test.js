/**
 * Test type: Component
 * Covers: modules/reports/components/detail/action-menu.vue
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { defineComponent, h } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

// The drawer is driven through its exposed open(); the spy is what the menu
// row must reach.
const { openDrawer } = vi.hoisted(() => ({ openDrawer: vi.fn() }))
vi.mock('../../report-history-drawer.vue', () => ({
  default: defineComponent({
    name: 'ReportHistoryDrawer',
    props: ['moduleName', 'resourceId', 'reportName'],
    setup(_, { expose }) {
      expose({ open: openDrawer })
      return () => h('div', { class: 'stub-history-drawer' })
    },
  }),
}))

import ActionMenu from '../action-menu.vue'

const hide = vi.fn()

// Local stubs: the harness's global M* stubs render only the default slot and
// expose nothing, while the menu needs the trigger/menu slots and `hide()`.
const stubs = {
  FlotoActionMenuWrapper: { template: '<div><slot /></div>' },
  MDropdown: {
    template: '<div class="dropdown"><slot name="trigger" /><slot name="menu" /></div>',
    methods: { hide },
  },
  MMenu: { template: '<ul><slot /></ul>' },
  MMenuItem: { template: '<li><slot /></li>' },
  MButton: { template: '<button><slot /></button>' },
  MIcon: { props: ['name'], template: '<i :data-name="name" />' },
  FlotoLink: { name: 'FlotoLink', props: ['to'], template: '<a><slot /></a>' },
  FlotoDeleteBtn: {
    props: ['message'],
    emits: ['confirm'],
    template: '<div class="delete-btn" @click="$emit(\'confirm\')"><slot /></div>',
  },
}

const report = { id: 7, name: 'SLA Breach Summary', moduleName: 'request', canDelete: true }

const mountMenu = (props = {}) =>
  mount(ActionMenu, { props: { report, ...props }, global: { stubs } })

describe('ReportDetailActionMenu', () => {
  beforeEach(() => vi.clearAllMocks())

  it('closes the menu and opens the history drawer from the View History row', async () => {
    const wrapper = mountMenu()
    await wrapper.find('#history-action-item').trigger('click')
    expect(hide).toHaveBeenCalledTimes(1)
    expect(openDrawer).toHaveBeenCalledTimes(1)
  })

  it('keeps the drawer outside the dropdown, hidden, with the report identifiers', () => {
    const wrapper = mountMenu()
    const drawer = wrapper.findComponent({ name: 'ReportHistoryDrawer' })
    expect(drawer.exists()).toBe(true)
    expect(wrapper.find('.dropdown').findComponent({ name: 'ReportHistoryDrawer' }).exists()).toBe(
      false
    )
    expect(drawer.classes()).toContain('hidden')
    expect(drawer.props()).toEqual({
      moduleName: 'request',
      resourceId: 7,
      reportName: 'SLA Breach Summary',
    })
  })

  it('closes the menu when Duplicate is picked and links to the create page as a clone', async () => {
    const wrapper = mountMenu()
    const row = wrapper.find('#duplicate-action-item')
    expect(row.findComponent({ name: 'FlotoLink' }).props('to')).toEqual({
      name: 'reports.create',
      state: { selectedModule: 'request', cloningId: 7 },
    })
    await row.trigger('click')
    expect(hide).toHaveBeenCalledTimes(1)
  })

  it('shows Delete only when the report may be deleted', () => {
    expect(mountMenu().find('#delete-action-item').exists()).toBe(true)
    expect(
      mountMenu({ report: { ...report, canDelete: false } })
        .find('#delete-action-item')
        .exists()
    ).toBe(false)
  })

  it('emits delete and closes the menu once the delete is confirmed', async () => {
    const wrapper = mountMenu()
    await wrapper.find('.delete-btn').trigger('click')
    expect(hide).toHaveBeenCalledTimes(1)
    expect(wrapper.emitted('delete')).toHaveLength(1)
  })

  it('renders every row with the shared icon + text markup', () => {
    const wrapper = mountMenu()
    const rows = wrapper.findAll('li')
    expect(rows).toHaveLength(3)
    rows.forEach((row) => {
      expect(row.find('.action-menu-icon').exists()).toBe(true)
      expect(row.find('.action-menu-text').exists()).toBe(true)
    })
  })
})
