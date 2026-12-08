import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

// ── Hoisted mock state ──────────────────────────────────────────────────────

const mockUpdateDelegateApprovalApi = vi.hoisted(() =>
  vi.fn().mockResolvedValue({ id: 1, enabled: true, userId: 5 })
)

// ── Module mocks ────────────────────────────────────────────────────────────

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (key) => key,
    tc: (key) => key,
  }),
}))

vi.mock('@components/layout/profile/api', () => ({
  updateDelegateApprovalApi: (...args) => mockUpdateDelegateApprovalApi(...args),
}))

vi.mock('@components/layout/profile/delegate-approval-form.vue', () => ({
  default: {
    name: 'DelegateApprovalForm',
    props: ['modelValue', 'resourceId'],
    emits: ['update:modelValue'],
    template: '<div class="delegate-approval-form" />',
  },
}))

// ── Imports (after mocks) ───────────────────────────────────────────────────

import DelegateApprovalDrawer from '../delegate-approval-drawer.vue'

// ── Tests ───────────────────────────────────────────────────────────────────

describe('DelegateApprovalDrawer', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  const defaultProps = {
    item: { id: 1, name: 'John Doe' },
  }

  const mountDrawer = (opts = {}) =>
    shallowMount(DelegateApprovalDrawer, {
      props: { ...defaultProps, ...opts.props },
      global: {
        stubs: {
          FlotoDrawerForm: {
            name: 'FlotoDrawerForm',
            props: ['open'],
            emits: ['cancel', 'hide', 'submit'],
            template: `
              <div class="floto-drawer-form" v-if="open">
                <slot name="header" />
                <slot />
                <slot name="actions" :submit="() => $emit('submit')" :hide="() => $emit('hide')" />
              </div>
            `,
          },
          DelegateApprovalForm: {
            name: 'DelegateApprovalForm',
            props: ['modelValue', 'resourceId'],
            template: '<div class="delegate-approval-form" />',
          },
        },
        ...(opts.global || {}),
      },
    })

  it('renders trigger slot with default user-plus icon', () => {
    const wrapper = mountDrawer()
    expect(wrapper.findComponent({ name: 'MIcon' }).exists()).toBe(true)
  })

  it('opens drawer on triggerAction', async () => {
    const wrapper = mountDrawer()
    // Drawer should be closed initially
    expect(wrapper.find('.floto-drawer-form').exists()).toBe(false)

    // Click the outer anchor to trigger
    await wrapper.find('a').trigger('click')
    vi.advanceTimersByTime(150)
    await flushPromises()

    expect(wrapper.find('.floto-drawer-form').exists()).toBe(true)
  })

  it('emits trigger event on triggerAction', async () => {
    const wrapper = mountDrawer()
    await wrapper.find('a').trigger('click')
    expect(wrapper.emitted('trigger')).toHaveLength(1)
  })

  it('handleSubmit calls updateDelegateApprovalApi with correct params', async () => {
    const wrapper = mountDrawer()
    // Open drawer
    await wrapper.find('a').trigger('click')
    vi.advanceTimersByTime(150)
    await flushPromises()

    // Call handleSubmit via setup state
    const state = wrapper.vm.$.setupState
    state.delegateApprovalFormData = { enabled: true, userId: 5 }
    await state.handleSubmit()
    await flushPromises()

    expect(mockUpdateDelegateApprovalApi).toHaveBeenCalledWith(1, { enabled: true, userId: 5 })
  })

  it('handleSubmit closes drawer on success', async () => {
    const wrapper = mountDrawer()
    // Open drawer
    await wrapper.find('a').trigger('click')
    vi.advanceTimersByTime(150)
    await flushPromises()
    expect(wrapper.find('.floto-drawer-form').exists()).toBe(true)

    const state = wrapper.vm.$.setupState
    await state.handleSubmit()
    await flushPromises()

    expect(state.isDrawerOpen).toBe(false)
  })

  it('handleDrawer closes drawer', async () => {
    const wrapper = mountDrawer()
    // Open drawer
    await wrapper.find('a').trigger('click')
    vi.advanceTimersByTime(150)
    await flushPromises()

    const state = wrapper.vm.$.setupState
    expect(state.isDrawerOpen).toBe(true)
    state.handleDrawer()
    expect(state.isDrawerOpen).toBe(false)
  })

  it('shows processing state during submit', async () => {
    // Make the API call hang
    let resolveApi
    mockUpdateDelegateApprovalApi.mockReturnValue(
      new Promise((resolve) => {
        resolveApi = resolve
      })
    )

    const wrapper = mountDrawer()
    await wrapper.find('a').trigger('click')
    vi.advanceTimersByTime(150)
    await flushPromises()

    const state = wrapper.vm.$.setupState
    expect(state.processing).toBe(false)

    const submitPromise = state.handleSubmit()
    await flushPromises()
    expect(state.processing).toBe(true)

    resolveApi({ id: 1, enabled: true })
    await submitPromise
    await flushPromises()
    expect(state.processing).toBe(false)
  })

  it('renders DelegateApprovalForm inside drawer when open', async () => {
    const wrapper = mountDrawer()
    await wrapper.find('a').trigger('click')
    vi.advanceTimersByTime(150)
    await flushPromises()

    expect(wrapper.findComponent({ name: 'DelegateApprovalForm' }).exists()).toBe(true)
  })

  it('handleSubmit calls handleDrawer when item has no id', async () => {
    const wrapper = shallowMount(DelegateApprovalDrawer, {
      props: { item: undefined },
      global: {
        stubs: {
          FlotoDrawerForm: {
            name: 'FlotoDrawerForm',
            props: ['open'],
            template: '<div class="floto-drawer-form" v-if="open"><slot /></div>',
          },
          DelegateApprovalForm: {
            name: 'DelegateApprovalForm',
            props: ['modelValue', 'resourceId'],
            template: '<div />',
          },
        },
      },
    })

    // Open then submit
    await wrapper.find('a').trigger('click')
    vi.advanceTimersByTime(150)
    await flushPromises()

    const state = wrapper.vm.$.setupState
    await state.handleSubmit()
    await flushPromises()

    // Should not call API, just close the drawer
    expect(mockUpdateDelegateApprovalApi).not.toHaveBeenCalled()
    expect(state.isDrawerOpen).toBe(false)
  })
})

describe('DelegateApprovalDrawer header', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  const mountOpen = async (item) => {
    const wrapper = shallowMount(DelegateApprovalDrawer, {
      props: { item },
      global: {
        stubs: {
          FlotoDrawerForm: {
            name: 'FlotoDrawerForm',
            props: ['open'],
            emits: ['cancel', 'hide', 'submit'],
            template: `
              <div class="floto-drawer-form" v-if="open">
                <div class="dh"><slot name="header" /></div>
                <slot />
              </div>
            `,
          },
        },
      },
    })
    wrapper.vm.$.setupState.triggerAction()
    vi.advanceTimersByTime(100)
    await wrapper.vm.$nextTick()
    return wrapper
  }

  it('titles the drawer with the selected team member', async () => {
    const wrapper = await mountOpen({ id: 1, name: 'John Doe' })

    expect(wrapper.find('.dh').text()).toBe('John Doe')
  })

  it('leaves the title blank when opened without an item', async () => {
    const wrapper = await mountOpen(undefined)

    expect(wrapper.find('.dh').text()).toBe('')
  })
})

describe('DelegateApprovalDrawer form binding', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  const mountOpenWithForm = async (item = { id: 7, name: 'Ada' }) => {
    const wrapper = shallowMount(DelegateApprovalDrawer, {
      props: { item },
      global: {
        stubs: {
          FlotoDrawerForm: {
            name: 'FlotoDrawerForm',
            props: ['open'],
            emits: ['cancel', 'hide', 'submit'],
            template: '<div v-if="open"><slot /></div>',
          },
          DelegateApprovalForm: {
            name: 'DelegateApprovalForm',
            props: {
              modelValue: { type: Object, default: () => ({}) },
              resourceId: { type: Number, default: undefined },
            },
            emits: ['update:modelValue'],
            template: '<div class="daf" />',
          },
        },
      },
    })
    wrapper.vm.$.setupState.triggerAction()
    vi.advanceTimersByTime(100)
    await wrapper.vm.$nextTick()
    return wrapper
  }

  it('passes the member id to the delegate form', async () => {
    const wrapper = await mountOpenWithForm({ id: 7, name: 'Ada' })

    expect(wrapper.findComponent({ name: 'DelegateApprovalForm' }).props('resourceId')).toBe(7)
  })

  it('updates the form data from the delegate form v-model', async () => {
    const wrapper = await mountOpenWithForm()
    const payload = { delegateApprovalUserId: 42, enabled: true }

    await wrapper
      .findComponent({ name: 'DelegateApprovalForm' })
      .vm.$emit('update:modelValue', payload)

    expect(wrapper.vm.$.setupState.delegateApprovalFormData).toEqual(payload)
  })

  it('submits the edited form data for the selected member', async () => {
    const wrapper = await mountOpenWithForm({ id: 7, name: 'Ada' })
    await wrapper
      .findComponent({ name: 'DelegateApprovalForm' })
      .vm.$emit('update:modelValue', { delegateApprovalUserId: 42 })

    wrapper.vm.$.setupState.handleSubmit()

    expect(mockUpdateDelegateApprovalApi).toHaveBeenCalledWith(7, { delegateApprovalUserId: 42 })
  })
})
