import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import FlotoNavList from '../_base-nav-list.vue'

const VIEWPORT = 400

// jsdom lays nothing out, so the scroll element is supplied here: the windowing reads
// only scrollTop and clientHeight off it.
const makeScrollView = (el) => ({
  name: 'FlotoScrollView',
  template: '<div><slot /></div>',
  methods: { getScrollElement: () => el },
})

const MSubMenu = {
  name: 'MSubMenu',
  props: ['menuKey'],
  template: `<div class="submenu"><div class="submenu-title"><slot name="title" /></div><slot /></div>`,
}
const MMenu = {
  name: 'MMenu',
  props: ['openKeys'],
  emits: ['openChange'],
  template: `<div class="menu" :data-open="(openKeys || []).join(',')"><slot /></div>`,
}

const many = (n) => Array.from({ length: n }, (_, i) => ({ id: i + 1 }))

const groups = [
  { key: 'mine', name: 'Mine', icon: 'user', items: [{ id: 1 }, { id: 2 }] },
  { key: 'shared', name: 'Shared', items: [{ id: 3 }] },
]

const build = (props = {}, el = { scrollTop: 0, clientHeight: VIEWPORT }) => {
  const scrollEl = { addEventListener() {}, removeEventListener() {}, ...el }
  return mount(FlotoNavList, {
    props: { groups, ...props },
    global: {
      stubs: {
        MMenu,
        MSubMenu,
        FlotoScrollView: makeScrollView(scrollEl),
        // the global FlotoNoData stub renders no slots, so the message needs its own
        FlotoNoData: { template: '<div><slot name="message" /></div>' },
      },
    },
    slots: { row: '<div class="row">{{ params.item.id }}</div>' },
  })
}

const rowIds = (wrapper) => wrapper.findAll('.row').map((r) => Number(r.text()))

describe('FlotoNavList', () => {
  it('renders one submenu per group, with the full count on the header', () => {
    const wrapper = build()
    expect(wrapper.findAll('.submenu')).toHaveLength(2)
    expect(wrapper.findAll('.nav-list__count').map((c) => c.text())).toEqual(['2', '1'])
    expect(rowIds(wrapper)).toEqual([1, 2, 3])
  })

  it('renders only the rows near the viewport, not the whole group', async () => {
    const wrapper = build({ groups: [{ key: 'mine', name: 'Mine', items: many(500) }] })
    await wrapper.vm.$nextTick()
    const ids = rowIds(wrapper)
    // a 400px viewport at 34px a row is ~12 rows, plus the buffer either side
    expect(ids.length).toBeGreaterThan(10)
    expect(ids.length).toBeLessThan(30)
    expect(ids[0]).toBe(1)
    expect(wrapper.findAll('.submenu')).toHaveLength(1)
  })

  it('scrolls the window down the group, padding the height it skipped', async () => {
    const scrollEl = { scrollTop: 3400, clientHeight: VIEWPORT }
    const wrapper = build({ groups: [{ key: 'mine', name: 'Mine', items: many(500) }] }, scrollEl)
    await wrapper.vm.$nextTick()
    const ids = rowIds(wrapper)
    expect(ids[0]).toBeGreaterThan(90)
    const spacers = wrapper.findAll('li[aria-hidden="true"]')
    // the skipped rows above and below are still accounted for, so the bar stays honest
    const total = spacers.reduce(
      (sum, s) => sum + parseInt(s.attributes('style').match(/\d+/)[0], 10),
      0
    )
    expect(total + ids.length * 34).toBe(500 * 34)
  })

  it('renders no rows for a group ant reports as closed', async () => {
    const wrapper = build()
    await wrapper.findComponent(MMenu).vm.$emit('openChange', ['shared'])
    expect(wrapper.find('.menu').attributes('data-open')).toBe('shared')
    expect(rowIds(wrapper)).toEqual([3])
    expect(wrapper.findAll('.submenu')).toHaveLength(2)
  })

  it('opens a group a filter change adds later', async () => {
    const wrapper = build({ groups: [groups[0]] })
    await wrapper.setProps({ groups })
    expect(wrapper.find('.menu').attributes('data-open')).toBe('mine,shared')
  })

  it('shows the empty state instead of the menu when there are no groups', () => {
    const wrapper = build({ groups: [], emptyMessage: 'Nothing here' })
    expect(wrapper.find('.menu').exists()).toBe(false)
    expect(wrapper.text()).toContain('Nothing here')
  })
})
