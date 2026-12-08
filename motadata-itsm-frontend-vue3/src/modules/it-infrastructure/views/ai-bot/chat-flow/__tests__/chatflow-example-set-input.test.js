import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))

import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import ChatFlowExamplesSetInput from '../chatflow-example-set-input.vue'

const mountInput = (props = {}) =>
  shallowMount(ChatFlowExamplesSetInput, {
    props: { modelValue: [], ...props },
    global: {
      stubs: {
        MultipleFormItems: { name: 'MultipleFormItems', template: '<div />' },
        ChatFlowExampleItemRow: { name: 'ChatFlowExampleItemRow', template: '<div />' },
      },
    },
  })

describe('ChatFlowExamplesSetInput', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('renders without errors', () => {
    const wrapper = mountInput()
    expect(wrapper.exists()).toBe(true)
  })

  it('has component name ChatFlowExamplesSetInput', () => {
    const wrapper = mountInput()
    expect(wrapper.vm.$options.name).toBe('ChatFlowExamplesSetInput')
  })

  it('computed examples getter returns modelValue', () => {
    const items = [{ example: 'hello', guid: 'g1' }]
    const wrapper = mountInput({ modelValue: items })
    expect(wrapper.vm.$.setupState.examples).toEqual(items)
  })

  it('computed examples getter returns empty array when modelValue is null/undefined', () => {
    const wrapper = mountInput({ modelValue: null })
    expect(wrapper.vm.$.setupState.examples).toEqual([])
  })

  it('computed examples setter emits update:modelValue', async () => {
    const wrapper = mountInput({ modelValue: [] })
    const newItems = [{ example: 'new', guid: 'g2' }]
    wrapper.vm.$.setupState.examples = newItems
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0]).toEqual([newItems])
  })

  it('computed examples setter emits empty array when set to null', async () => {
    const wrapper = mountInput({ modelValue: [{ example: 'x', guid: 'g3' }] })
    wrapper.vm.$.setupState.examples = null
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:modelValue')[0]).toEqual([[]])
  })
})
