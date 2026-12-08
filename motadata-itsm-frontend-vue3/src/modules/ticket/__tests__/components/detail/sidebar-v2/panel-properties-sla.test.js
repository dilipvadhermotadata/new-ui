import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { defineComponent, h, ref } from 'vue'
import { shallowMount } from '@vue/test-utils'
import { slotStub } from '@tests/helpers/slot-stub'

const NOW = 1_700_000_000_000
const MIN = 60000
const HOUR = 60 * MIN
const DAY = 24 * HOUR
const WEEK = 7 * DAY

const ctl = vi.hoisted(() => ({
  portal: { value: false },
  fields: { value: [] },
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k, named) => (named ? `${k}|${Object.values(named).join('|')}` : k),
    tc: (k) => k,
  }),
}))
vi.mock('@/composables/useCustomizableLayout', () => ({
  useCustomizableLayout: (_k, sections) => ({
    order: { value: sections },
    setOrder: vi.fn(),
    defaultOrder: () => sections,
  }),
}))
vi.mock('@/composables/usePinnedFields', () => ({
  usePinnedFields: () => ({
    pinned: { value: [] },
    pinnedCustomFieldKeys: { value: [] },
    isPinned: () => false,
    togglePin: vi.fn(),
  }),
}))
vi.mock('@/state/msp-config', () => ({
  useMspConfigComputed: () => ({ enableMsp: { value: false } }),
}))
vi.mock('@/state/form', () => ({
  useFormComputed: () => ({
    requestFields: () => ctl.fields.value,
    changeFields: () => ctl.fields.value,
  }),
}))
vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({ isPortalLogin: ctl.portal, user: { value: { id: 1 } } }),
}))
vi.mock('@/filters/datetime', () => ({ default: (v) => `dt:${v}` }))
vi.mock('@/modules/ticket/composables/useChangeCalendarEvents', () => ({
  useChangeCalendarEvents: () => ({ events: ref([{ id: 'e1' }]), title: ref('Cal') }),
}))

import PanelProperties from '@/modules/ticket/components/detail/sidebar-v2/panel-properties.vue'

const DatePicker = defineComponent({
  name: 'FlotoDatePicker',
  props: ['modelValue', 'defaultOpen'],
  emits: ['change', 'hide'],
  setup: () => () => h('div', { class: 'due-picker' }),
})
const SlaHistory = defineComponent({
  name: 'SlaHistoryTab',
  props: ['resourceId', 'moduleName'],
  setup: () => () => h('div', { class: 'sla-history' }),
})
const Drawer = defineComponent({
  name: 'FlotoDrawer',
  props: ['open'],
  emits: ['update:open'],
  setup:
    (_, { slots }) =>
    () =>
      h('div', { class: 'drawer' }, slots.default?.()),
})
const FieldFilter = defineComponent({
  name: 'FieldFilterDropdown',
  props: ['modelValue', 'options'],
  emits: ['change'],
  setup: () => () => h('div', { class: 'filter' }),
})
const UserDrawer = defineComponent({
  name: 'FlotoUserDrawer',
  props: ['userId'],
  setup: () => () => h('div', { class: 'user-drawer' }),
})
const ContactInfo = defineComponent({
  name: 'ContactInfoCard',
  props: ['userId'],
  setup: () => () => h('div', { class: 'contact' }),
})
const Calendar = defineComponent({
  name: 'ChangeCalendar',
  props: ['events'],
  setup: () => () => h('div', { class: 'calendar' }),
})

const wrappers = []
const mountPanel = (props = {}) => {
  const w = shallowMount(PanelProperties, {
    props: {
      moduleName: 'request',
      resource: { id: 1, dueBy: 0 },
      modelValue: {},
      ...props,
    },
    global: {
      stubs: {
        MCollapse: { template: '<div><slot /></div>' },
        MCollapsePanel: {
          props: ['stableKey'],
          template: '<section :data-key="stableKey"><slot name="header" /><slot /></section>',
        },
        MTooltip: slotStub('MTooltip'),
        MButton: { template: '<button v-bind="$attrs"><slot /></button>' },
        MIcon: { template: '<i v-bind="$attrs" />' },
        FlotoDatePicker: DatePicker,
        SlaHistoryTab: SlaHistory,
        FlotoDrawer: Drawer,
        FieldFilterDropdown: FieldFilter,
        FlotoUserDrawer: UserDrawer,
        ContactInfoCard: ContactInfo,
        ChangeCalendar: Calendar,
        CustomFieldPinProvider: { template: '<div><slot /></div>' },
      },
    },
  })
  wrappers.push(w)
  return w
}
const resource = (over) => ({ id: 1, dueBy: 0, ...over })
const rows = (w) => w.findAll('.sla-rows > .sla-row')
const rowByLabel = (w, text) => rows(w).find((r) => r.find('.sla-label-text').text() === text)

describe('PanelProperties SLA section', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(NOW)
    ctl.portal.value = false
    ctl.fields.value = []
  })
  afterEach(() => {
    wrappers.splice(0).forEach((w) => w.unmount())
    vi.useRealTimers()
  })

  describe('resolution row', () => {
    it('always renders, with a placeholder and hint when no due date is set', () => {
      const w = mountPanel()
      const row = rowByLabel(w, 'prefix_due_in|resolution')
      expect(row.find('.sla-pill').text()).toBe('---')
      expect(row.text()).toContain('No due date set')
    })

    it.each([
      [2 * WEEK + 3 * DAY, '2w 3d'],
      [WEEK + HOUR, '1w'],
      [2 * DAY + 4 * HOUR, '2d 4h'],
      [3 * DAY, '3d'],
      [5 * HOUR + 10 * MIN, '5h 10m'],
      [5 * HOUR, '5h'],
      [45 * MIN, '45m'],
    ])('a pending due date %i ms away reads %s', (offset, text) => {
      const w = mountPanel({ resource: resource({ dueBy: NOW + offset }) })
      const row = rowByLabel(w, 'prefix_due_in|resolution')
      expect(row.find('.sla-pill').text()).toBe(text)
      expect(row.find('.sla-pill').classes()).toContain('text-secondary-green')
      expect(row.text()).toContain(`Due by dt:${NOW + offset}`)
    })

    it('an overdue due date is marked breached in red', () => {
      const w = mountPanel({ resource: resource({ dueBy: NOW - 3 * HOUR }) })
      const row = rowByLabel(w, 'resolution')
      expect(row.find('.sla-label-status').text()).toBe('breached')
      expect(row.find('.sla-pill').text()).toBe('3h')
      expect(row.find('.sla-pill').classes()).toContain('text-secondary-red')
    })

    it('a negative due date means the counter stopped, not breached', () => {
      const w = mountPanel({ resource: resource({ dueBy: -(NOW + DAY) }) })
      const row = rowByLabel(w, 'resolution')
      expect(row.find('.sla-label-status').exists()).toBe(false)
      expect(row.find('.sla-pill').text()).toBe('0m')
      expect(row.find('.sla-pill').classes()).toContain('text-secondary-orange')
      expect(row.text()).toContain(`Due by dt:${NOW + DAY}`)
    })
  })

  describe('response and OLA rows', () => {
    it('skipped when their due values are missing', () => {
      expect(rows(mountPanel())).toHaveLength(1)
    })

    it('response shows Met with a responded tooltip once the first response happened', () => {
      const w = mountPanel({
        resource: resource({ responseDue: NOW + HOUR, firstResponseTime: 555 }),
      })
      const row = rowByLabel(w, 'first_response')
      expect(row.find('.sla-label-status').text()).toBe('Met')
      expect(row.text()).toContain('Responded dt:555')
    })

    it('OLA is labelled and due in the future', () => {
      const w = mountPanel({ resource: resource({ olaDueBy: NOW + 30 * MIN }) })
      const row = rowByLabel(w, 'prefix_due_in|OLA')
      expect(row.find('.sla-pill').text()).toBe('30m')
    })
  })

  describe('due-date editing', () => {
    it('pencil opens the picker; choosing a date saves dueBy and closes it', async () => {
      const w = mountPanel({ resource: resource({ dueBy: NOW + HOUR }) })
      expect(w.find('.due-picker').exists()).toBe(false)
      await w.find('.sla-edit-btn').trigger('click')
      const picker = w.findComponent({ name: 'FlotoDatePicker' })
      expect(picker.props('modelValue')).toBe(NOW + HOUR)
      picker.vm.$emit('change', 42)
      await w.vm.$nextTick()
      expect(w.emitted('update:modelValue')).toEqual([[{ dueBy: 42 }]])
      expect(w.find('.due-picker').exists()).toBe(false)
    })

    it('the picker closes itself on hide without saving', async () => {
      const w = mountPanel({ resource: resource({ dueBy: NOW + HOUR }) })
      await w.find('.sla-edit-btn').trigger('click')
      w.findComponent({ name: 'FlotoDatePicker' }).vm.$emit('hide')
      await w.vm.$nextTick()
      expect(w.find('.due-picker').exists()).toBe(false)
      expect(w.emitted('update:modelValue')).toBeUndefined()
    })

    it.each([
      ['disabled', { disabled: true }],
      ['not allowed to edit due by', { isAllowedToEditDueBy: false }],
    ])('no pencil when %s', (_, props) => {
      expect(mountPanel(props).find('.sla-edit-wrap').exists()).toBe(false)
    })
  })

  describe('achieved-by rows', () => {
    const full = {
      firstResponseTime: 10,
      firstResponseBy: 1,
      resolvedAt: 20,
      resolvedBy: 2,
      closedAt: 30,
      closedBy: 0,
    }
    const labels = (w) => rows(w).map((r) => r.find('.sla-label-text').text())

    it('technician sees first response, resolved and closed, with ---  for a missing user', () => {
      const w = mountPanel({ resource: resource(full) })
      expect(labels(w)).toEqual(
        expect.arrayContaining(['first_response_by', 'resolved_by', 'closed_by'])
      )
      expect(
        w.findAllComponents({ name: 'FlotoUserDrawer' }).map((c) => c.props('userId'))
      ).toEqual([1, 2])
      expect(rowByLabel(w, 'closed_by').text()).toContain('---')
    })

    it('the allow-list can hide first response', () => {
      const w = mountPanel({ resource: resource(full), allowedFields: ['dueBy'] })
      expect(labels(w)).not.toContain('first_response_by')
      const ok = mountPanel({ resource: resource(full), allowedFields: ['firstResponseTime'] })
      expect(labels(ok)).toContain('first_response_by')
    })

    it('a portal requester sees neither resolved nor closed on a request', () => {
      ctl.portal.value = true
      const w = mountPanel({ resource: resource(full) })
      expect(labels(w)).toContain('first_response_by')
      expect(labels(w)).not.toContain('resolved_by')
      expect(labels(w)).not.toContain('closed_by')
    })

    it('a portal requester still sees closed-by on a change', () => {
      ctl.portal.value = true
      const w = mountPanel({ moduleName: 'change', resource: resource(full) })
      expect(labels(w)).toEqual(expect.arrayContaining(['closed_by']))
      expect(labels(w)).not.toContain('first_response_by')
    })

    it('resolved-by is limited to request and problem', () => {
      expect(labels(mountPanel({ moduleName: 'change', resource: resource(full) }))).not.toContain(
        'resolved_by'
      )
      expect(labels(mountPanel({ moduleName: 'problem', resource: resource(full) }))).toContain(
        'resolved_by'
      )
    })
  })

  it('shows the SLA penalty only when there is one', () => {
    expect(
      rowByLabel(mountPanel({ resource: resource({ slaPenalty: 50 }) }), 'penalty').text()
    ).toContain('$50')
    expect(rowByLabel(mountPanel(), 'penalty')).toBeUndefined()
  })

  describe('SLA history', () => {
    it('button opens the drawer with the history for this record', async () => {
      const w = mountPanel({ resource: resource({ id: 9 }) })
      expect(w.findComponent({ name: 'SlaHistoryTab' }).exists()).toBe(false)
      await w.find('.sla-history-btn').trigger('click')
      const tab = w.findComponent({ name: 'SlaHistoryTab' })
      expect(tab.props()).toMatchObject({ resourceId: 9, moduleName: 'request' })
      w.findComponent({ name: 'FlotoDrawer' }).vm.$emit('update:open', false)
      await w.vm.$nextTick()
      expect(w.findComponent({ name: 'SlaHistoryTab' }).exists()).toBe(false)
    })

    it('button is absent when history is not shown', () => {
      expect(mountPanel({ showSlaHistory: false }).find('.sla-history-btn').exists()).toBe(false)
    })
  })

  describe('other sections and filter', () => {
    it('filter dropdown choice becomes the active filter', async () => {
      const w = mountPanel()
      w.findComponent({ name: 'FieldFilterDropdown' }).vm.$emit('change', { key: 'required' })
      await w.vm.$nextTick()
      expect(w.findComponent({ name: 'FieldFilterDropdown' }).props('modelValue')).toBe('required')
    })

    it('change shows the calendar with the composable events', () => {
      const w = mountPanel({ moduleName: 'change' })
      expect(w.findComponent({ name: 'ChangeCalendar' }).props('events')).toEqual([{ id: 'e1' }])
    })

    it('request has no calendar, and the requester card follows the requester id', () => {
      const w = mountPanel({ resource: resource({ requesterId: 77 }) })
      expect(w.findComponent({ name: 'ChangeCalendar' }).exists()).toBe(false)
      expect(w.findComponent({ name: 'ContactInfoCard' }).props('userId')).toBe(77)
    })

    it('the full-form icon on the custom section is hidden when disabled', () => {
      ctl.fields.value = [{ id: 10, title: 'Cost' }]
      const on = mountPanel()
      on.find('.pp-panel-expand-icon').trigger('click')
      expect(on.emitted('edit')).toHaveLength(1)
      expect(mountPanel({ disabled: true }).find('.pp-panel-expand-icon').exists()).toBe(false)
    })
  })
})
