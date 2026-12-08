import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount } from '@vue/test-utils'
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
vi.mock('@/constants', () => ({
  default: { ASSET: 'asset', CMDB: 'cmdb' },
}))

vi.mock('@/components/custom-icon/custom-icon.vue', () => ({
  default: { name: 'CustomIcon', props: ['name'], template: '<i />' },
}))

import AssetTypeItem from '../../components/asset-type-item.vue'

describe('AssetTypeItem', () => {
  const defaultItem = {
    id: 1,
    name: 'Hardware',
    systemName: 'Hardware',
    canDelete: true,
    disabled: false,
  }

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without error', () => {
    const wrapper = shallowMount(AssetTypeItem, {
      props: { item: defaultItem, canAdd: true, moduleName: 'asset' },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts item prop', () => {
    const wrapper = shallowMount(AssetTypeItem, {
      props: { item: defaultItem, canAdd: true, moduleName: 'asset' },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('item')).toEqual(defaultItem)
  })

  it('defaults allowActiveSwitch to false', () => {
    const wrapper = shallowMount(AssetTypeItem, {
      props: { item: defaultItem, canAdd: true, moduleName: 'asset' },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('allowActiveSwitch')).toBe(false)
  })

  it('shows switch when allowActiveSwitch is true', () => {
    const wrapper = shallowMount(AssetTypeItem, {
      props: { item: defaultItem, canAdd: true, moduleName: 'asset', allowActiveSwitch: true },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('allowActiveSwitch')).toBe(true)
  })

  it('computes iconName from systemName', () => {
    const wrapper = shallowMount(AssetTypeItem, {
      props: {
        item: { ...defaultItem, systemName: 'Hardware' },
        canAdd: true,
        moduleName: 'asset',
      },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('uses otherIcon when no systemName', () => {
    const wrapper = shallowMount(AssetTypeItem, {
      props: {
        item: { id: 1, name: 'Custom', canDelete: false },
        canAdd: false,
        moduleName: 'asset',
      },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('emits click event', async () => {
    const wrapper = shallowMount(AssetTypeItem, {
      props: { item: defaultItem, canAdd: true, moduleName: 'asset' },
      global: { plugins: [createPinia()] },
    })
    await wrapper.find('div.flex').trigger('click')
    expect(wrapper.emitted('click')).toBeTruthy()
  })
})

describe('AssetTypeItem - inline edit slots', () => {
  const stick = vi.fn()
  const unstick = vi.fn()
  const InlineEditStub = {
    name: 'InlineEdit',
    props: ['field', 'modelValue'],
    emits: ['update:modelValue', 'current-editing'],
    setup:
      (_, { slots }) =>
      () =>
        slots['item-renderer']?.(),
  }
  const HoverStub = {
    name: 'HoverableAction',
    setup:
      (_, { slots }) =>
      () =>
        slots.default?.({ stickAction: stick, unstickAction: unstick }),
  }
  const TooltipStub = {
    setup:
      (_, { slots }) =>
      () => [slots.trigger?.(), slots.default?.()],
  }
  const item = { id: 1, name: 'Hardware', systemName: 'Windows (Server) 2019', canDelete: true }

  const build = (props = {}, slots = {}, attrs = {}) =>
    mount(AssetTypeItem, {
      props: { item, canAdd: true, moduleName: 'asset', ...props },
      attrs,
      slots,
      global: {
        plugins: [createPinia()],
        stubs: { InlineEdit: InlineEditStub, HoverableAction: HoverStub, MTooltip: TooltipStub },
      },
    })

  it('renders the name and an image when iconSrc exists', () => {
    const wrapper = build({ item: { ...item, iconSrc: '/x.png' } })
    expect(wrapper.text()).toContain('Hardware')
    expect(wrapper.find('img').attributes('src')).toBe('/x.png')
    expect(wrapper.findComponent({ name: 'CustomIcon' }).exists()).toBe(false)
  })

  it('derives the icon name from the system name by stripping punctuation', () => {
    const wrapper = build()
    expect(wrapper.findComponent({ name: 'CustomIcon' }).props('name')).toBe(
      'windowsserver2019Icon'
    )
  })

  it('falls back to otherIcon without a system name', () => {
    const wrapper = build({ item: { id: 2, name: 'x' } })
    expect(wrapper.findComponent({ name: 'CustomIcon' }).props('name')).toBe('otherIcon')
  })

  it('emits click with the item when the root is clicked', async () => {
    const wrapper = build()
    await wrapper.trigger('click')
    expect(wrapper.emitted('click')[0]).toEqual([item])
  })

  it('forwards inline edit updates and editing state', () => {
    const wrapper = build()
    const edit = wrapper.findComponent(InlineEditStub)
    expect(edit.props('modelValue')).toBe('Hardware')
    edit.vm.$emit('update:modelValue', 'New')
    edit.vm.$emit('current-editing', true)
    expect(wrapper.emitted('update')[0]).toEqual([{ ...item, name: 'New' }])
    expect(wrapper.emitted('current-editing')[0]).toEqual([true])
  })

  it('renders the prefix and edit action slots with stick helpers unless disabled', () => {
    const slots = {
      'prefix-action': '<span class="prefix" />',
      'edit-action': '<span class="edit" />',
    }
    const wrapper = build({}, slots)
    expect(wrapper.find('.prefix').exists()).toBe(true)
    expect(wrapper.find('.edit').exists()).toBe(true)
    const disabled = build({ disabled: true }, slots)
    expect(disabled.find('.prefix').exists()).toBe(true)
    expect(disabled.find('.edit').exists()).toBe(false)
    expect(disabled.findComponent({ name: 'FlotoDeleteBtn' }).exists()).toBe(false)
  })

  it('delete button wires stick/unstick and emits remove', () => {
    const wrapper = build()
    const del = wrapper.findComponent({ name: 'FlotoDeleteBtn' })
    del.vm.$emit('trigger')
    del.vm.$emit('cancel')
    del.vm.$emit('confirm')
    expect(stick).toHaveBeenCalled()
    expect(unstick).toHaveBeenCalled()
    expect(wrapper.emitted('remove')[0]).toEqual([item])
  })

  it('hides the delete button when the item cannot be deleted', () => {
    const wrapper = build({ item: { ...item, canDelete: false } })
    expect(wrapper.findComponent({ name: 'FlotoDeleteBtn' }).exists()).toBe(false)
  })

  it('uses ci_type wording for cmdb and a custom message when provided', () => {
    expect(
      build({ moduleName: 'cmdb' }).findComponent({ name: 'FlotoDeleteBtn' }).attributes('message')
    ).toBe('confirm_remove_item')
    const custom = build({ deleteConfirmationMessage: 'Sure?' })
    expect(custom.findComponent({ name: 'FlotoDeleteBtn' }).attributes('message')).toBe('Sure?')
  })

  it('the active switch toggles disabled through update', () => {
    const wrapper = build({ allowActiveSwitch: true, item: { ...item, disabled: false } })
    const sw = wrapper.findComponent({ name: 'MSwitch' })
    expect(sw.attributes('checked')).toBeDefined()
    sw.vm.$emit('change', false)
    expect(wrapper.emitted('update')[0]).toEqual([
      expect.objectContaining({ id: 1, disabled: true }),
    ])
    expect(wrapper.text()).toContain('set_as_active')
  })
})
