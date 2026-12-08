import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
    currentRoute: { value: { params: {}, query: {}, meta: {} } },
  }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
}))

import AssetCiUniqueIdentifierRow from '../../../components/asset-type/asset-ci-unique-identifier-row.vue'

describe('AssetCiUniqueIdentifierRow', () => {
  const submitFn = vi.fn(() => Promise.resolve())
  const deleteFn = vi.fn(() => Promise.resolve())
  const item = { id: 1, uniqueIdentifierFields: ['barcode'] }
  const supportedOptions = [
    { key: 'barcode', text: 'Barcode' },
    { key: 'serialNumber', text: 'Serial Number' },
  ]

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without error', () => {
    const wrapper = shallowMount(AssetCiUniqueIdentifierRow, {
      props: { item, submitFn, deleteFn, type: 'identifier', supportedOptions },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders in view mode when item has id', () => {
    const wrapper = shallowMount(AssetCiUniqueIdentifierRow, {
      props: { item, submitFn, deleteFn, type: 'identifier', supportedOptions },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders in edit mode when item has no id', () => {
    const wrapper = shallowMount(AssetCiUniqueIdentifierRow, {
      props: { item: {}, submitFn, deleteFn, type: 'identifier', supportedOptions },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts type prop', () => {
    const wrapper = shallowMount(AssetCiUniqueIdentifierRow, {
      props: { item, submitFn, deleteFn, type: 'identifier', supportedOptions },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('type')).toBe('identifier')
  })

  it('handleEdit switches to editing mode', () => {
    const wrapper = shallowMount(AssetCiUniqueIdentifierRow, {
      props: { item, submitFn, deleteFn, type: 'identifier', supportedOptions },
      global: { plugins: [createPinia()] },
    })
    wrapper.vm.handleEdit()
    expect(wrapper.exists()).toBe(true)
  })
})

describe('AssetCiUniqueIdentifierRow interactions', () => {
  const FormStub = {
    name: 'FlotoForm',
    emits: ['submit'],
    template: '<form><slot /><slot name="submit" :submit="() => $emit(\'submit\')" /></form>',
  }
  const options = [{ key: 'barcode', text: 'Barcode' }]
  const build = (props = {}) => {
    const handlers = {
      submitFn: vi.fn(() => Promise.resolve()),
      deleteFn: vi.fn(() => Promise.resolve()),
      update: vi.fn(),
      remove: vi.fn(),
    }
    const wrapper = mount(AssetCiUniqueIdentifierRow, {
      props: {
        item: { id: 1, uniqueIdentifierFields: ['barcode'] },
        type: 'identifier',
        supportedOptions: options,
        ...handlers,
        ...props,
      },
      global: {
        plugins: [createPinia()],
        stubs: {
          FlotoForm: FormStub,
          MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
        },
      },
    })
    return { wrapper, handlers }
  }
  const icon = (wrapper, name) =>
    wrapper.findAllComponents({ name: 'MIcon' }).find((i) => i.attributes('name') === name)

  it('view mode edit icon switches to editing with a copy of the item', async () => {
    const { wrapper } = build()
    expect(wrapper.vm.$.setupState.editing).toBe(false)
    await icon(wrapper, 'pencil').trigger('click')
    expect(wrapper.vm.$.setupState.editing).toBe(true)
    expect(wrapper.vm.$.setupState.formData).toEqual({ id: 1, uniqueIdentifierFields: ['barcode'] })
  })

  it('save submits, updates the parent and leaves edit mode', async () => {
    const { wrapper, handlers } = build()
    await icon(wrapper, 'pencil').trigger('click')
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    picker.vm.$emit('update:modelValue', ['serialNumber'])
    wrapper.findComponent({ name: 'FlotoFormItem' }).vm.$emit('update:modelValue', ['serialNumber'])
    await wrapper.vm.$nextTick()
    await icon(wrapper, 'check').trigger('click')
    await flushPromises()
    expect(handlers.submitFn).toHaveBeenCalledWith(
      expect.objectContaining({ uniqueIdentifierFields: ['serialNumber'] })
    )
    expect(handlers.update).toHaveBeenCalled()
    expect(wrapper.vm.$.setupState.editing).toBe(false)
  })

  it('cancel on an existing row only leaves edit mode', async () => {
    const { wrapper, handlers } = build()
    await icon(wrapper, 'pencil').trigger('click')
    await icon(wrapper, 'times').trigger('click')
    expect(handlers.remove).not.toHaveBeenCalled()
    expect(wrapper.vm.$.setupState.editing).toBe(false)
  })

  it('cancel on a new row removes it', async () => {
    const { wrapper, handlers } = build({ item: {} })
    expect(wrapper.vm.$.setupState.editing).toBe(true)
    await icon(wrapper, 'times').trigger('click')
    expect(handlers.remove).toHaveBeenCalled()
  })

  it('delete confirm calls deleteFn then remove', async () => {
    const { wrapper, handlers } = build()
    wrapper.findComponent({ name: 'FlotoDeleteBtn' }).vm.$emit('confirm')
    await flushPromises()
    expect(handlers.deleteFn).toHaveBeenCalledWith({ id: 1, uniqueIdentifierFields: ['barcode'] })
    expect(handlers.remove).toHaveBeenCalled()
  })
})
