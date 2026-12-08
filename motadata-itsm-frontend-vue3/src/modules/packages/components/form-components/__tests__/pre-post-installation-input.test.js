import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

let idCounter = 0
vi.mock('@utils/id', () => ({
  generateId: vi.fn(() => `gen-${++idCounter}`),
}))

vi.mock('@components/multiple-form-item.vue', () => ({
  default: {
    name: 'MultipleFormItems',
    props: ['modelValue', 'buttonSize', 'showIcon', 'sortable', 'sortableProps', 'sortKey', 'defaultData', 'maxItems'],
    emits: ['update:modelValue'],
    template: `<div class="multiple-form-items-stub">
      <slot name="add-item" :add="add" />
      <slot v-for="(item, idx) in modelValue" :item="item" :index="idx" :remove="() => onRemove(idx)" />
    </div>`,
    methods: {
      add() {
        this.$emit('update:modelValue', [...(this.modelValue || []), { commandOrder: 0 }])
      },
      onRemove(index) {
        const next = [...(this.modelValue || [])]
        next.splice(index, 1)
        this.$emit('update:modelValue', next)
      },
    },
  },
}))

vi.mock('../pre-post-installation-item-row.vue', () => ({
  default: {
    name: 'PrePostInstallationItemRow',
    props: ['item', 'remove', 'actionType'],
    template: '<div class="row-stub" />',
  },
}))

import PrePostInstallationInput from '../pre-post-installation-input.vue'

describe('packages/pre-post-installation-input.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    idCounter = 0
  })

  it('renders without errors', () => {
    const wrapper = mount(PrePostInstallationInput)
    expect(wrapper.exists()).toBe(true)
  })

  it('has component name PrePostInstallationInput', () => {
    const wrapper = mount(PrePostInstallationInput)
    expect(wrapper.vm.$options.name).toBe('PrePostInstallationInput')
  })

  it('renders MultipleFormItems with provided modelValue', () => {
    const wrapper = mount(PrePostInstallationInput, {
      props: { modelValue: [{ commandOrder: 1 }, { commandOrder: 2 }] },
    })
    expect(wrapper.findComponent({ name: 'MultipleFormItems' }).exists()).toBe(true)
  })

  it('emits update:modelValue with new array on add', async () => {
    const wrapper = mount(PrePostInstallationInput, {
      props: { modelValue: [] },
    })
    const mfi = wrapper.findComponent({ name: 'MultipleFormItems' })
    mfi.vm.add()
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0][0]).toEqual([{ commandOrder: 0 }])
  })

  it('treats null modelValue as empty array (computed get)', () => {
    const wrapper = mount(PrePostInstallationInput, {
      props: { modelValue: null },
    })
    expect(wrapper.vm.$.setupState.installationAction).toEqual([])
  })

  it('emits empty array when set with falsy value', () => {
    const wrapper = mount(PrePostInstallationInput, {
      props: { modelValue: [{ a: 1 }] },
    })
    wrapper.vm.$.setupState.installationAction = null
    expect(wrapper.emitted('update:modelValue')[0][0]).toEqual([])
  })

  it('renders item rows for each modelValue entry', () => {
    const wrapper = mount(PrePostInstallationInput, {
      props: {
        modelValue: [
          { commandOrder: 0, guid: 'a' },
          { commandOrder: 1, guid: 'b' },
        ],
      },
    })
    expect(wrapper.findAllComponents({ name: 'PrePostInstallationItemRow' })).toHaveLength(2)
  })
})
