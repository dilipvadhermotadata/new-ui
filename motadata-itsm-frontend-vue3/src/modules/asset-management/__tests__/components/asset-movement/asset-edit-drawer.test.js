import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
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
vi.mock('../../../components/asset-movement/asset-edit-form.vue', () => ({
  default: { name: 'AssetEditForm', template: '<div />' },
}))

import AssetEditDrawer from '../../../components/asset-movement/asset-edit-drawer.vue'

describe('AssetEditDrawer', () => {
  const update = vi.fn(() => Promise.resolve())
  const defaultValue = { id: 1, name: 'AST-001', displayName: 'Laptop' }

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without error', () => {
    const wrapper = shallowMount(AssetEditDrawer, {
      props: { update, defaultValue },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts update prop', () => {
    const wrapper = shallowMount(AssetEditDrawer, {
      props: { update, defaultValue },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('update')).toBe(update)
  })

  it('accepts defaultValue prop', () => {
    const wrapper = shallowMount(AssetEditDrawer, {
      props: { update, defaultValue },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('defaultValue')).toEqual(defaultValue)
  })

  it('defaults disabled to false', () => {
    const wrapper = shallowMount(AssetEditDrawer, {
      props: { update, defaultValue },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('disabled')).toBe(false)
  })

  it('triggerAction emits trigger', () => {
    const wrapper = shallowMount(AssetEditDrawer, {
      props: { update, defaultValue },
      global: { plugins: [createPinia()] },
    })
    wrapper.vm.triggerAction()
    expect(wrapper.emitted('trigger')).toBeTruthy()
  })
})

describe('AssetEditDrawer - drawer behaviour', () => {
  const defaultValue = { id: 1, name: 'AST-001', displayName: 'Laptop' }
  const submitSlot = vi.fn()
  const hideSlot = vi.fn()
  const DrawerFormStub = {
    name: 'FlotoDrawerForm',
    props: ['open'],
    emits: ['submit', 'cancel'],
    setup(_, { slots }) {
      return () => [
        slots.header?.(),
        slots.default?.(),
        slots.actions?.({ submit: submitSlot, hide: hideSlot }),
      ]
    },
  }
  const TooltipStub = {
    setup:
      (_, { slots }) =>
      () => [slots.trigger?.(), slots.default?.()],
  }
  const build = (update, props = {}) =>
    mount(AssetEditDrawer, {
      props: { update, defaultValue, movementType: 'repair', ...props },
      global: {
        plugins: [createPinia()],
        stubs: { FlotoDrawerForm: DrawerFormStub, MTooltip: TooltipStub },
      },
    })

  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('renders the header and the anchor aria label', () => {
    const wrapper = build(vi.fn())
    expect(wrapper.text()).toContain('edit_name_display')
    expect(wrapper.findComponent({ name: 'FlotoAnchorLink' }).attributes('aria-label')).toBe(
      'edit_name_display'
    )
  })

  it('clicking the anchor emits trigger and opens the drawer after the delay', async () => {
    const wrapper = build(vi.fn())
    wrapper.findComponent({ name: 'FlotoAnchorLink' }).vm.$emit('click')
    expect(wrapper.emitted('trigger')).toHaveLength(1)
    expect(wrapper.vm.showForm).toBe(false)
    wrapper.vm.formData.name = 'edited'
    await vi.advanceTimersByTimeAsync(400)
    expect(wrapper.vm.showForm).toBe(true)
    expect(wrapper.vm.formData).toEqual(defaultValue)
  })

  it('submit calls update with the form data, closes and clears processing', async () => {
    const update = vi.fn(() => Promise.resolve())
    const wrapper = build(update)
    wrapper.vm.showForm = true
    wrapper.findComponent({ name: 'FlotoDrawerForm' }).vm.$emit('submit')
    expect(wrapper.vm.processing).toBe(true)
    await vi.advanceTimersByTimeAsync(0)
    expect(update).toHaveBeenCalledWith(defaultValue)
    expect(wrapper.vm.showForm).toBe(false)
    expect(wrapper.vm.processing).toBe(false)
  })

  it('cancel closes the drawer', async () => {
    const wrapper = build(vi.fn())
    wrapper.vm.showForm = true
    wrapper.findComponent({ name: 'FlotoDrawerForm' }).vm.$emit('cancel')
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.showForm).toBe(false)
  })

  it('form v-model and resetForm replace formData', async () => {
    const wrapper = build(vi.fn())
    const form = wrapper.findComponent({ name: 'AssetEditForm' })
    form.vm.$emit('update:modelValue', { id: 5 })
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.formData).toEqual({ id: 5 })
    wrapper.vm.resetForm({ id: 6 })
    expect(wrapper.vm.formData).toEqual({ id: 6 })
  })

  it('action buttons call the slot submit and hide', async () => {
    const wrapper = build(vi.fn())
    await wrapper.find('#update-btn').trigger('click')
    await wrapper.find('#cancel-btn').trigger('click')
    expect(submitSlot).toHaveBeenCalled()
    expect(hideSlot).toHaveBeenCalled()
  })

  it('a new defaultValue prop resets formData', async () => {
    const wrapper = build(vi.fn())
    await wrapper.setProps({ defaultValue: { id: 2, name: 'B' } })
    expect(wrapper.vm.formData).toEqual({ id: 2, name: 'B' })
  })
})
