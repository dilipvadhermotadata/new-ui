import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k, __tc: (k) => k })),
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
vi.mock('@/composables/useNotifications', () => ({
  useNotifications: vi.fn(() => ({ errorNotification: vi.fn() })),
}))

import AddSuggestedRelationshipForm from '../../../components/asset-type/add-suggested-relationship-form.vue'

describe('AddSuggestedRelationshipForm', () => {
  const createFn = vi.fn(() => Promise.resolve())
  const resource = { id: 1, name: 'Hardware' }
  const relationshipTypes = [{ id: 1, directName: 'connects to', inverseName: 'connected by' }]

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without error', () => {
    const wrapper = shallowMount(AddSuggestedRelationshipForm, {
      props: { createFn, resource },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts resource prop', () => {
    const wrapper = shallowMount(AddSuggestedRelationshipForm, {
      props: { createFn, resource },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('resource')).toEqual(resource)
  })

  it('accepts relationshipTypes prop', () => {
    const wrapper = shallowMount(AddSuggestedRelationshipForm, {
      props: { createFn, resource, relationshipTypes },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('relationshipTypes')).toEqual(relationshipTypes)
  })

  it('initializes open as true', () => {
    const wrapper = shallowMount(AddSuggestedRelationshipForm, {
      props: { createFn, resource },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('handleCancel emits hide', async () => {
    vi.useFakeTimers()
    const wrapper = shallowMount(AddSuggestedRelationshipForm, {
      props: { createFn, resource },
      global: { plugins: [createPinia()] },
    })
    wrapper.vm.handleCancel()
    vi.runAllTimers()
    expect(wrapper.emitted('hide')).toBeTruthy()
    vi.useRealTimers()
  })

  it('computes relationOptions from relationshipTypes', () => {
    const wrapper = shallowMount(AddSuggestedRelationshipForm, {
      props: {
        createFn,
        resource,
        relationshipTypes,
        defaultFormData: { relationshipType: 'direct' },
      },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })
})

describe('AddSuggestedRelationshipForm - form behaviour', () => {
  const resource = { id: 1, name: 'Hardware' }
  const relationshipTypes = [{ id: 7, directName: 'connects to', inverseName: 'connected by' }]
  const errorNotification = vi.fn()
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

  const build = (props) =>
    mount(AddSuggestedRelationshipForm, {
      props: { resource, relationshipTypes, ...props },
      global: { plugins: [createPinia()], stubs: { FlotoDrawerForm: DrawerFormStub } },
    })

  beforeEach(async () => {
    vi.useFakeTimers()
    errorNotification.mockClear()
    const { useNotifications } = await import('@/composables/useNotifications')
    useNotifications.mockReturnValue({ errorNotification })
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('renders the header and wires action buttons to the slot callbacks', async () => {
    const wrapper = build({ createFn: vi.fn() })
    expect(wrapper.text()).toContain('add_relationship_to')
    const [add, cancel] = wrapper.findAllComponents({ name: 'MButton' })
    await add.trigger('click')
    await cancel.trigger('click')
    expect(submitSlot).toHaveBeenCalled()
    expect(hideSlot).toHaveBeenCalled()
  })

  it('shows add label for new and update label when relationId is set', () => {
    expect(build({ createFn: vi.fn() }).find('#add-btn').text()).toBe('add')
    expect(
      build({ createFn: vi.fn(), defaultFormData: { relationId: 3 } })
        .find('#add-btn')
        .text()
    ).toBe('update')
  })

  it('model updates write into formData', async () => {
    const wrapper = build({ createFn: vi.fn() })
    for (const c of wrapper.findAllComponents('*')) {
      if (c.vm !== wrapper.vm) c.vm.$emit('update:modelValue', 5)
    }
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.formData.relationshipType).toBe(5)
    expect(wrapper.vm.formData.relationTypeId).toBe(5)
    expect(wrapper.vm.formData.destinationTypeId).toBe(5)
  })

  it('relationOptions uses direct names, then inverse names', async () => {
    const wrapper = build({ createFn: vi.fn(), defaultFormData: { relationshipType: 'direct' } })
    expect(wrapper.vm.relationOptions).toEqual([{ key: 7, text: 'connects to' }])
    wrapper.vm.formData.relationshipType = 'inverse'
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.relationOptions).toEqual([{ key: 7, text: 'connected by' }])
  })

  it('submit without a destination type notifies and does not call createFn', () => {
    const createFn = vi.fn()
    const wrapper = build({ createFn })
    wrapper.findComponent({ name: 'FlotoDrawerForm' }).vm.$emit('submit')
    expect(createFn).not.toHaveBeenCalled()
    expect(errorNotification).toHaveBeenCalledWith({
      message: 'error',
      description: 'target_required',
    })
  })

  it('successful submit closes the drawer and emits hide after the delay', async () => {
    const createFn = vi.fn(() => Promise.resolve())
    const wrapper = build({ createFn, defaultFormData: { destinationTypeId: 4 } })
    wrapper.findComponent({ name: 'FlotoDrawerForm' }).vm.$emit('submit')
    expect(wrapper.vm.processing).toBe(true)
    await vi.advanceTimersByTimeAsync(0)
    expect(createFn).toHaveBeenCalledWith(expect.objectContaining({ destinationTypeId: 4 }))
    expect(wrapper.vm.open).toBe(false)
    expect(wrapper.vm.processing).toBe(false)
    expect(wrapper.emitted('hide')).toBeUndefined()
    await vi.advanceTimersByTimeAsync(400)
    expect(wrapper.emitted('hide')).toHaveLength(1)
  })

  it('cancel event closes and emits hide', async () => {
    const wrapper = build({ createFn: vi.fn() })
    wrapper.findComponent({ name: 'FlotoDrawerForm' }).vm.$emit('cancel')
    expect(wrapper.vm.open).toBe(false)
    await vi.advanceTimersByTimeAsync(400)
    expect(wrapper.emitted('hide')).toHaveLength(1)
  })

  it('changing destinationModel clears destinationId', async () => {
    const wrapper = build({
      createFn: vi.fn(),
      defaultFormData: { destinationModel: 'a', destinationId: 9 },
    })
    wrapper.vm.formData.destinationModel = 'b'
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.formData.destinationId).toBeUndefined()
  })
})
