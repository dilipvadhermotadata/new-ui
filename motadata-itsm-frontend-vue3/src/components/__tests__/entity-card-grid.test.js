import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import EntityCardGrid from '@components/entity-card-grid.vue'

describe('EntityCardGrid', () => {
  const items = [{ id: 1 }, { id: 2 }, { id: 3 }, { id: 4 }]

  it('renders without errors', () => {
    const wrapper = mount(EntityCardGrid, {
      props: { items: [] },
      slots: { default: '<div />' },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('chunks items into rows of 3 by default', () => {
    const wrapper = mount(EntityCardGrid, {
      props: { items },
      slots: { default: '<div class="card" />' },
    })
    const rows = wrapper.findAllComponents({ name: 'MRow' })
    expect(rows).toHaveLength(2)
  })

  it('last row holds the remainder, not padded', () => {
    const wrapper = mount(EntityCardGrid, {
      props: { items },
      slots: { default: '<div class="card" />' },
    })
    const rows = wrapper.findAllComponents({ name: 'MRow' })
    expect(rows[0].findAllComponents({ name: 'MCol' })).toHaveLength(3)
    expect(rows[1].findAllComponents({ name: 'MCol' })).toHaveLength(1)
  })

  it('respects a custom perRow', () => {
    const wrapper = mount(EntityCardGrid, {
      props: { items, perRow: 2 },
      slots: { default: '<div class="card" />' },
    })
    const rows = wrapper.findAllComponents({ name: 'MRow' })
    expect(rows).toHaveLength(2)
    expect(rows[0].findAllComponents({ name: 'MCol' })).toHaveLength(2)
  })

  it('sizes each MCol to 12/perRow', () => {
    // MCol is auto-stubbed in this test environment without a declared
    // `size` prop, so its bound value lands as a plain attribute.
    const wrapper = mount(EntityCardGrid, {
      props: { items, perRow: 4 },
      slots: { default: '<div class="card" />' },
    })
    const col = wrapper.findComponent({ name: 'MCol' })
    expect(col.attributes('size')).toBe('3')
  })

  it('passes each item to the default scoped slot', () => {
    const wrapper = mount(EntityCardGrid, {
      props: { items },
      slots: {
        default: `<template #default="{ item }"><div class="card">{{ item.id }}</div></template>`,
      },
    })
    const cards = wrapper.findAll('.card')
    expect(cards.map((c) => c.text())).toEqual(['1', '2', '3', '4'])
  })

  it('renders no rows when items is empty', () => {
    const wrapper = mount(EntityCardGrid, {
      props: { items: [] },
      slots: { default: '<div class="card" />' },
    })
    expect(wrapper.findAllComponents({ name: 'MRow' })).toHaveLength(0)
  })
})
