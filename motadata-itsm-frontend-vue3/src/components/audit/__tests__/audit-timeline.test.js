import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/filters/datetime', () => ({
  default: (value, format) => `${format}:${value}`,
}))

vi.mock('@/components/audit/audit.vue', () => ({
  default: {
    name: 'Audit',
    props: ['parentId', 'moduleName', 'id'],
    template: '<li class="audit-item"><slot name="action" /></li>',
  },
}))

import AuditTimeline from '../audit-timeline.vue'

const TimelineStub = { name: 'MTimeline', template: '<ul class="timeline"><slot /></ul>' }

const mountTimeline = (items, slots) =>
  mount(AuditTimeline, {
    props: { items, parentId: 5, moduleName: 'request' },
    slots,
    global: { stubs: { MTimeline: TimelineStub } },
  })

const at = (id, iso) => ({ id, createdAt: new Date(iso).getTime() })

describe('AuditTimeline', () => {
  it('renders nothing but the timeline when there are no items', () => {
    const wrapper = mountTimeline([])
    expect(wrapper.findAll('.audit-day-divider')).toHaveLength(0)
    expect(wrapper.findAllComponents({ name: 'Audit' })).toHaveLength(0)
  })

  it('groups entries from the same day under one divider', () => {
    const wrapper = mountTimeline([
      at(1, '2024-03-05T08:00:00'),
      at(2, '2024-03-05T10:00:00'),
      at(3, '2024-03-06T09:00:00'),
    ])
    expect(wrapper.findAll('.audit-day-divider')).toHaveLength(2)
    const groups = wrapper.vm.$.setupState.groups
    expect(groups.map((g) => g.items.map((i) => i.id))).toEqual([[1, 2], [3]])
    expect(groups[0].dayKey).toBe('2024-03-05')
    expect(groups[0].label).toContain('ddd, MMM DD, YYYY')
  })

  it('starts a new group when the day repeats non-consecutively', () => {
    const wrapper = mountTimeline([
      at(1, '2024-03-05T08:00:00'),
      at(2, '2024-03-06T08:00:00'),
      at(3, '2024-03-05T09:00:00'),
    ])
    expect(wrapper.vm.$.setupState.groups).toHaveLength(3)
  })

  it('passes parent id, module name and item fields to each Audit', () => {
    const wrapper = mountTimeline([at(7, '2024-03-05T08:00:00')])
    const audit = wrapper.findComponent({ name: 'Audit' })
    expect(audit.props()).toMatchObject({ parentId: 5, moduleName: 'request', id: 7 })
  })

  it('forwards the action slot with the item when provided', () => {
    const wrapper = mountTimeline([at(7, '2024-03-05T08:00:00')], {
      action: '<template #action="{ item }"><b class="act">{{ item.id }}</b></template>',
    })
    expect(wrapper.find('.act').text()).toBe('7')
  })

  it('omits the action slot when the consumer gives none', () => {
    const wrapper = mountTimeline([at(7, '2024-03-05T08:00:00')])
    expect(wrapper.find('.act').exists()).toBe(false)
  })

  it('treats a missing items list as empty', () => {
    const wrapper = mount(AuditTimeline, {
      props: { items: null, parentId: 1, moduleName: 'request' },
      global: { stubs: { MTimeline: TimelineStub } },
    })
    expect(wrapper.vm.$.setupState.groups).toEqual([])
  })
})
