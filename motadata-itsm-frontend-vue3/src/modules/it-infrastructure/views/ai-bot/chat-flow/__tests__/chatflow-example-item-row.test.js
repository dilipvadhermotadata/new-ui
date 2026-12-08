import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('@/utils/id', () => ({ generateId: () => 'mocked-guid' }))

import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import ChatFlowExampleItemRow from '../chatflow-example-item-row.vue'

describe('ChatFlowExampleItemRow', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(ChatFlowExampleItemRow, {
      props: {
        item: { example: 'Test example', guid: 'item-guid-1' },
        update: vi.fn(),
        remove: vi.fn(),
      },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('has component name ChatFlowExampleItemRow', () => {
    const wrapper = shallowMount(ChatFlowExampleItemRow, {
      props: {
        item: { example: 'Hello', guid: 'guid-1' },
        update: vi.fn(),
        remove: vi.fn(),
      },
    })
    expect(wrapper.vm.$options.name).toBe('ChatFlowExampleItemRow')
  })

  it('accepts item prop as Object', () => {
    const item = { example: 'Sample', guid: 'guid-2' }
    const wrapper = shallowMount(ChatFlowExampleItemRow, {
      props: { item, update: vi.fn(), remove: vi.fn() },
    })
    expect(wrapper.props('item')).toEqual(item)
  })

  it('accepts update and remove props as Functions', () => {
    const updateFn = vi.fn()
    const removeFn = vi.fn()
    const wrapper = shallowMount(ChatFlowExampleItemRow, {
      props: { item: { example: '', guid: 'g1' }, update: updateFn, remove: removeFn },
    })
    expect(typeof wrapper.props('update')).toBe('function')
    expect(typeof wrapper.props('remove')).toBe('function')
  })

  it('renders with default empty item when no props provided', () => {
    const wrapper = shallowMount(ChatFlowExampleItemRow)
    expect(wrapper.exists()).toBe(true)
    expect(wrapper.props('item')).toEqual({})
  })
})
