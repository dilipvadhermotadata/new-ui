import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

const mockCreateServiceCatalogEmailNotificationApi = vi.fn().mockResolvedValue({})
vi.mock('@modules/email-notification/email-notification-api', () => ({
  createServiceCatalogEmailNotificationApi: (...args) =>
    mockCreateServiceCatalogEmailNotificationApi(...args),
}))

vi.mock('@components/item-selection-list/email-notification-list.vue', () => ({
  default: { name: 'EmailNotificationList', template: '<div class="email-notification-list" />' },
}))

import { mount, shallowMount } from '@vue/test-utils'
import ServiceCatalogEmailNotificationDrawer from '../service-catalog-email-notification-drawer.vue'

// Renders the #trigger slot (bound to the drawer's `open` fn, matching the real
// FlotoDrawer API) so the trigger button can be exercised.
const FlotoDrawerStub = {
  name: 'FlotoDrawer',
  props: ['open', 'width'],
  methods: { hide: vi.fn() },
  setup(_, { emit }) {
    return { show: () => emit('update:open', true) }
  },
  template:
    '<div class="mock-drawer">' +
    '<slot name="trigger" :open="show" />' +
    '<slot name="title" />' +
    '<slot />' +
    '<slot name="actions" :hide="hide" />' +
    '</div>',
}

const MButtonStub = {
  name: 'MButton',
  props: ['variant'],
  emits: ['click'],
  template: '<button class="m-button-stub" @click="$emit(\'click\')"><slot /></button>',
}

const mountWithTrigger = (props = {}) =>
  mount(ServiceCatalogEmailNotificationDrawer, {
    props: { parentResourceId: 5, parentModule: 'service_catalog', ...props },
    global: {
      stubs: { FlotoDrawer: FlotoDrawerStub, MButton: MButtonStub },
    },
  })

describe('ServiceCatalogEmailNotificationDrawer', () => {
  const defaultProps = {
    parentResourceId: 5,
    parentModule: 'service_catalog',
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(ServiceCatalogEmailNotificationDrawer, {
      props: defaultProps,
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('initializes isOpen as false', () => {
    const wrapper = shallowMount(ServiceCatalogEmailNotificationDrawer, {
      props: defaultProps,
    })
    expect(wrapper.vm.$.setupState.isOpen).toBe(false)
  })

  it('opens drawer when handleOpenDrawer is called', async () => {
    const wrapper = shallowMount(ServiceCatalogEmailNotificationDrawer, {
      props: defaultProps,
    })
    wrapper.vm.$.setupState.handleOpenDrawer()
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.$.setupState.isOpen).toBe(true)
  })

  it('calls createServiceCatalogEmailNotificationApi on submit', async () => {
    const wrapper = shallowMount(ServiceCatalogEmailNotificationDrawer, {
      props: defaultProps,
    })
    // Set selected items
    wrapper.vm.$.setupState.setSelectedItems([{ id: 10 }, { id: 20 }])
    await wrapper.vm.$.setupState.handleSubmit()
    expect(mockCreateServiceCatalogEmailNotificationApi).toHaveBeenCalledWith({
      serviceCatelogId: 5,
      copyWorkflowIds: [10, 20],
    })
  })

  it('emits refresh event after successful submit', async () => {
    const wrapper = shallowMount(ServiceCatalogEmailNotificationDrawer, {
      props: defaultProps,
    })
    wrapper.vm.$.setupState.setSelectedItems([])
    await wrapper.vm.$.setupState.handleSubmit()
    expect(wrapper.emitted('refresh')).toBeTruthy()
  })

  it('closes drawer after successful submit', async () => {
    const wrapper = shallowMount(ServiceCatalogEmailNotificationDrawer, {
      props: defaultProps,
    })
    wrapper.vm.$.setupState.handleOpenDrawer()
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.$.setupState.isOpen).toBe(true)
    wrapper.vm.$.setupState.setSelectedItems([])
    await wrapper.vm.$.setupState.handleSubmit()
    expect(wrapper.vm.$.setupState.isOpen).toBe(false)
  })

  describe('trigger button', () => {
    it('renders the trigger button with the add-notification label', () => {
      const wrapper = mountWithTrigger()
      // The trigger slot renders first, so its button is the first stub.
      const trigger = wrapper.findAll('.m-button-stub')[0]
      expect(trigger.exists()).toBe(true)
      expect(trigger.text()).toBe('add_email_notification')
    })

    it('opens the drawer when the trigger button is clicked', async () => {
      const wrapper = mountWithTrigger()
      expect(wrapper.vm.$.setupState.isOpen).toBe(false)
      await wrapper.findAll('.m-button-stub')[0].trigger('click')
      expect(wrapper.vm.$.setupState.isOpen).toBe(true)
    })
  })
})
