import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { h } from 'vue'

vi.mock('@/components/sortable/sortable-list-item.vue', () => ({
  default: {
    name: 'SortableListItem',
    props: ['disabled', 'useMargin', 'useSeperator', 'useBg'],
    render() {
      return h('div', { class: 'stub-SortableListItem' }, this.$slots.default?.())
    },
  },
}))

vi.mock('../status-item.vue', () => ({
  default: {
    name: 'StatusItem',
    props: ['status', 'moduleName', 'useSla', 'hideDefaultAction'],
    emits: ['update'],
    render() {
      return h('div', {
        class: 'stub-StatusItem',
        'data-status-id': this.status?.id,
        'data-use-sla': String(this.useSla),
        'data-hide-default-action': String(this.hideDefaultAction),
      })
    },
  },
}))

import DisabledItemList from '../disabled-item-list.vue'

const items = [
  { id: 1, name: 'Closed' },
  { id: 2, name: 'Resolved' },
  { id: 3, name: 'Cancelled' },
]

describe('disabled-item-list.vue', () => {
  it('renders one StatusItem per item', () => {
    const wrapper = mount(DisabledItemList, {
      props: { items, moduleName: 'request' },
    })
    expect(wrapper.findAll('.stub-StatusItem')).toHaveLength(3)
  })

  it('renders nothing when items is empty', () => {
    const wrapper = mount(DisabledItemList, {
      props: { items: [], moduleName: 'request' },
    })
    expect(wrapper.findAll('.stub-StatusItem')).toHaveLength(0)
  })

  it('passes useSla=true through to every StatusItem when no decideUseSlaFn is given', () => {
    const wrapper = mount(DisabledItemList, {
      props: { items, moduleName: 'request', useSla: true },
    })
    const stubs = wrapper.findAll('.stub-StatusItem')
    stubs.forEach((s) => {
      expect(s.attributes('data-use-sla')).toBe('true')
    })
  })

  it('lets decideUseSlaFn(index) override useSla per row when truthy', () => {
    const wrapper = mount(DisabledItemList, {
      props: {
        items,
        moduleName: 'request',
        useSla: false,
        decideUseSlaFn: (index) => index === 1, // only middle row
      },
    })
    const stubs = wrapper.findAll('.stub-StatusItem')
    expect(stubs[0].attributes('data-use-sla')).toBe('false')
    expect(stubs[1].attributes('data-use-sla')).toBe('true')
    expect(stubs[2].attributes('data-use-sla')).toBe('false')
  })

  it('falls back to useSla when decideUseSlaFn returns falsy', () => {
    const wrapper = mount(DisabledItemList, {
      props: {
        items,
        moduleName: 'request',
        useSla: true,
        decideUseSlaFn: () => false,
      },
    })
    wrapper.findAll('.stub-StatusItem').forEach((s) => {
      expect(s.attributes('data-use-sla')).toBe('true')
    })
  })

  it('propagates hideDefaultAction down to each StatusItem', () => {
    const wrapper = mount(DisabledItemList, {
      props: { items, moduleName: 'request', hideDefaultAction: true },
    })
    wrapper.findAll('.stub-StatusItem').forEach((s) => {
      expect(s.attributes('data-hide-default-action')).toBe('true')
    })
  })

  it('re-emits child update events as `update` with payload', async () => {
    const wrapper = mount(DisabledItemList, {
      props: { items, moduleName: 'request' },
    })
    const firstChild = wrapper.findAllComponents({ name: 'StatusItem' })[0]
    firstChild.vm.$emit('update', { id: 1, name: 'Renamed' })
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update')?.[0]?.[0]).toEqual({ id: 1, name: 'Renamed' })
  })
})
