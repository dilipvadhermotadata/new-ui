import { describe, it, expect, vi, afterEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn() }),
  useRoute: () => ({ params: {} }),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k }),
}))

import WaitForNode from '../wait-for-node.vue'

function createWrapper(propsOverrides = {}) {
  return shallowMount(WaitForNode, {
    props: {
      modelValue: {},
      ...propsOverrides,
    },
    global: {
      provide: {
        canvasContext: { selectedNode: { id: 'n1' }, allNodes: [] },
        workflowContext: { moduleName: 'request' },
      },
      stubs: {
        WaitForInput: {
          name: 'WaitForInput',
          props: ['modelValue'],
          emits: ['update:modelValue', 'description-change'],
          template: '<div />',
        },
      },
    },
  })
}

describe('WaitForNode', () => {
  afterEach(() => vi.restoreAllMocks())

  it('has the correct component name', () => {
    const name = WaitForNode.name || WaitForNode.__name
    expect(name).toMatch(/WaitForNode/i)
  })

  it('defaults unit to "hours" for a new node (empty modelValue)', async () => {
    const wrapper = createWrapper({ modelValue: {} })
    await wrapper.vm.$nextTick()
    await wrapper.vm.$nextTick()
    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    const last = emitted[emitted.length - 1][0]
    expect(last.unit).toBe('hours')
    expect(last.type).toBe('wait_for')
  })

  it('preserves saved unit "days" on mount (does not reset to hours)', async () => {
    const wrapper = createWrapper({
      modelValue: { unit: 'days', duration: 5, type: 'wait_for' },
    })
    await wrapper.vm.$nextTick()
    await wrapper.vm.$nextTick()
    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    const last = emitted[emitted.length - 1][0]
    expect(last.unit).toBe('days')
    expect(last.duration).toBe(5)
    expect(last.type).toBe('wait_for')
  })

  it('preserves saved unit "minutes" on mount', async () => {
    const wrapper = createWrapper({
      modelValue: { unit: 'minutes', duration: 30, type: 'wait_for' },
    })
    await wrapper.vm.$nextTick()
    await wrapper.vm.$nextTick()
    const emitted = wrapper.emitted('update:modelValue')
    const last = emitted[emitted.length - 1][0]
    expect(last.unit).toBe('minutes')
    expect(last.duration).toBe(30)
  })

  it('falls back to "hours" when legacy saved data has no unit', async () => {
    const wrapper = createWrapper({
      modelValue: { duration: 3, type: 'wait_for' },
    })
    await wrapper.vm.$nextTick()
    await wrapper.vm.$nextTick()
    const emitted = wrapper.emitted('update:modelValue')
    const last = emitted[emitted.length - 1][0]
    expect(last.unit).toBe('hours')
    expect(last.duration).toBe(3)
  })

  it('always forces type to "wait_for" regardless of modelValue type', async () => {
    const wrapper = createWrapper({
      modelValue: { unit: 'days', type: 'something_else' },
    })
    await wrapper.vm.$nextTick()
    await wrapper.vm.$nextTick()
    const emitted = wrapper.emitted('update:modelValue')
    const last = emitted[emitted.length - 1][0]
    expect(last.type).toBe('wait_for')
    expect(last.unit).toBe('days')
  })

  it('passes modelValue through to WaitForInput via v-model', async () => {
    const wrapper = createWrapper({
      modelValue: { unit: 'days', duration: 5, type: 'wait_for' },
    })
    await wrapper.vm.$nextTick()
    const child = wrapper.findComponent({ name: 'WaitForInput' })
    expect(child.exists()).toBe(true)
    expect(child.props('modelValue')).toEqual({ unit: 'days', duration: 5, type: 'wait_for' })
  })

  it('re-emits with forced type when child (WaitForInput) emits update:modelValue', async () => {
    const wrapper = createWrapper({ modelValue: { unit: 'hours', duration: 2 } })
    await wrapper.vm.$nextTick()
    await wrapper.vm.$nextTick()
    const child = wrapper.findComponent({ name: 'WaitForInput' })
    child.vm.$emit('update:modelValue', { unit: 'days', duration: 7 })
    await wrapper.vm.$nextTick()
    const emitted = wrapper.emitted('update:modelValue')
    const last = emitted[emitted.length - 1][0]
    expect(last.unit).toBe('days')
    expect(last.duration).toBe(7)
    expect(last.type).toBe('wait_for')
  })

  it('applies "hours" fallback when child emits a value without a unit field', async () => {
    const wrapper = createWrapper({ modelValue: {} })
    await wrapper.vm.$nextTick()
    await wrapper.vm.$nextTick()
    const child = wrapper.findComponent({ name: 'WaitForInput' })
    child.vm.$emit('update:modelValue', { duration: 10 })
    await wrapper.vm.$nextTick()
    const emitted = wrapper.emitted('update:modelValue')
    const last = emitted[emitted.length - 1][0]
    expect(last.unit).toBe('hours')
    expect(last.duration).toBe(10)
    expect(last.type).toBe('wait_for')
  })

  it('forwards description-change event from child', async () => {
    const wrapper = createWrapper({ modelValue: {} })
    await wrapper.vm.$nextTick()
    const child = wrapper.findComponent({ name: 'WaitForInput' })
    child.vm.$emit('description-change', 'wait for 5 days')
    await wrapper.vm.$nextTick()
    const emitted = wrapper.emitted('description-change')
    expect(emitted).toBeTruthy()
    expect(emitted[emitted.length - 1][0]).toBe('wait for 5 days')
  })
})
