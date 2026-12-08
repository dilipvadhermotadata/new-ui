import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

// Stands in for the real list: renders whatever item / no-data slots reach it.
vi.mock('../../components/propery-component-list/list-container.vue', () => ({
  default: {
    name: 'ListContainer',
    props: ['type'],
    template: `<div>
      <slot name="item" :item="{ id: 7 }" :can-edit="true">default-item</slot>
      <slot name="no-data">default-empty</slot>
    </div>`,
  },
}))

import PropertyComponentListContainer from '../../components/propery-component-list/propery-component-list-container.vue'

const mountContainer = (slots = {}) =>
  mount(PropertyComponentListContainer, {
    props: { resourceId: 1, resource: { id: 1 }, moduleName: 'asset_hardware', type: 'x' },
    slots,
  })

describe('PropertyComponentListContainer slot forwarding', () => {
  it('keeps the list defaults when the caller passes no slots', () => {
    const text = mountContainer().text()
    expect(text).toContain('default-item')
    expect(text).toContain('default-empty')
  })

  it('hands a caller item slot the record and edit state from the list', () => {
    const wrapper = mountContainer({
      item: `<template #item="{ item, canEdit }">card-{{ item.id }}-{{ canEdit }}</template>`,
    })
    expect(wrapper.text()).toContain('card-7-true')
    expect(wrapper.text()).not.toContain('default-item')
    expect(wrapper.text()).toContain('default-empty')
  })

  it('forwards a caller no-data slot, which receives no scope', () => {
    const wrapper = mountContainer({ 'no-data': 'nothing-here' })
    expect(wrapper.text()).toContain('nothing-here')
    expect(wrapper.text()).not.toContain('default-empty')
  })
})
