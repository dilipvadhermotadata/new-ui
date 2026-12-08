import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/utils/id', () => ({
  generateId: vi.fn(() => 'generated-id-1'),
}))

const mockGetSupportedDataApi = vi.fn().mockResolvedValue({
  items: [
    { key: 'cpu', name: 'CPU' },
    { key: 'ram', name: 'RAM' },
  ],
})
vi.mock('@/modules/asset-management/api/manage-baseline-api', () => ({
  getSupportedDataApi: () => mockGetSupportedDataApi(),
}))

const mockAuthStore = { isRtl: false }
vi.mock('@/state/auth/authStore', () => ({
  useAuthStore: () => mockAuthStore,
}))

vi.mock(
  '@/modules/asset/components/propery-component-list/property-component-provider.vue',
  () => ({
    default: {
      name: 'PropertyComponentProvider',
      template: '<div><slot /></div>',
    },
  })
)

vi.mock('./selected-baseline-attribute-list.vue', () => ({
  default: {
    name: 'SelectedBaselineAttributeList',
    props: ['modelValue', 'disabled', 'availableColumns'],
    emits: ['update:modelValue'],
    template: '<div class="selected-list" />',
  },
}))

vi.mock('./add-attribute-drawer.vue', () => ({
  default: {
    name: 'AddAttributeDrawer',
    props: ['defaultSelectedColumns', 'availableColumns', 'disabled'],
    emits: ['submit'],
    template: '<div class="add-attribute-drawer"><slot name="trigger" :open="() => {}" /></div>',
  },
}))

vi.mock('../selected-baseline-attribute-list.vue', () => ({
  default: {
    name: 'SelectedBaselineAttributeList',
    props: ['modelValue', 'disabled', 'availableColumns'],
    emits: ['update:modelValue'],
    template: '<div class="selected-list" />',
  },
}))

vi.mock('../add-attribute-drawer.vue', () => ({
  default: {
    name: 'AddAttributeDrawer',
    props: ['defaultSelectedColumns', 'availableColumns', 'disabled'],
    emits: ['submit'],
    template: '<div class="add-attribute-drawer"><slot name="trigger" :open="() => {}" /></div>',
  },
}))

import BaselineAttributeComponent from '../baseline-attribute-component.vue'

const mountComp = (props = {}) =>
  mount(BaselineAttributeComponent, {
    props: {
      modelValue: [],
      ...props,
    },
  })

describe('BaselineAttributeComponent', () => {
  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('loads available columns on mount', async () => {
    const wrapper = mountComp()
    await new Promise((r) => setTimeout(r, 0))
    const state = wrapper.vm.$.setupState
    expect(state.availableColumns).toHaveLength(2)
    expect(state.availableColumns[0].key).toBe('cpu')
  })

  it('loading starts as true and becomes false after fetch', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.loading).toBe(true)
    await new Promise((r) => setTimeout(r, 0))
    expect(state.loading).toBe(false)
  })

  it('isRtl reflects authStore.isRtl', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.isRtl).toBe(false)
  })

  it('attributes getter returns modelValue', () => {
    const wrapper = mountComp({ modelValue: [{ key: 'cpu', guid: '1' }] })
    const state = wrapper.vm.$.setupState
    expect(state.attributes).toHaveLength(1)
    expect(state.attributes[0].key).toBe('cpu')
  })

  it('attributes setter emits update:modelValue', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.attributes = [{ key: 'ram' }]
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0][0]).toMatchObject([{ key: 'ram' }])
  })

  it('handleSubmit keeps existing selected attributes and adds new ones', () => {
    const wrapper = mountComp({
      modelValue: [{ key: 'cpu', guid: 'old-guid' }],
    })
    const state = wrapper.vm.$.setupState
    // Submit with cpu (existing) + ram (new)
    state.handleSubmit([{ key: 'cpu' }, { key: 'ram' }])
    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    const result = emitted[0][0]
    expect(result.some((a) => a.key === 'cpu')).toBe(true)
    expect(result.some((a) => a.key === 'ram')).toBe(true)
  })

  it('handleSubmit removes attributes not in submitted list', () => {
    const wrapper = mountComp({
      modelValue: [
        { key: 'cpu', guid: 'g1' },
        { key: 'ram', guid: 'g2' },
      ],
    })
    const state = wrapper.vm.$.setupState
    // Only keep cpu
    state.handleSubmit([{ key: 'cpu' }])
    const emitted = wrapper.emitted('update:modelValue')
    const result = emitted[0][0]
    expect(result).toHaveLength(1)
    expect(result[0].key).toBe('cpu')
  })

  it('handleSubmit assigns guid to new attributes', () => {
    const wrapper = mountComp({ modelValue: [] })
    const state = wrapper.vm.$.setupState
    state.handleSubmit([{ key: 'cpu' }])
    const emitted = wrapper.emitted('update:modelValue')
    const result = emitted[0][0]
    expect(result[0].guid).toBe('generated-id-1')
  })
})
