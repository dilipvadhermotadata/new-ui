import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { nextTick } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __tc: (k) => k }),
}))

const mockCreateOrderPOApi = vi.fn()
vi.mock('../../purchase-api', () => ({
  createOrderPOApi: (...args) => mockCreateOrderPOApi(...args),
}))

import OrderPoDrawer from '../order-po-drawer.vue'

describe('OrderPoDrawer', () => {
  const defaultPurchase = {
    id: 1,
    name: 'PO-001',
    displayName: 'Purchase Order 001',
    vendorId: 10,
    vendorInfo: { email: 'vendor@example.com' },
    requiredByTime: null,
  }

  beforeEach(() => {
    vi.clearAllMocks()
    mockCreateOrderPOApi.mockResolvedValue({})
  })

  const mountComponent = (props = {}) => {
    return shallowMount(OrderPoDrawer, {
      props: { purchase: defaultPurchase, show: false, ...props },
    })
  }

  it('renders the component', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('initializes notify as true', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    expect(state.notify).toBe(true)
  })

  it('vendorEmail returns email when vendorId and vendorInfo present', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    expect(state.vendorEmail).toBe('vendor@example.com')
  })

  it('vendorEmail returns undefined when no vendorId', () => {
    const wrapper = mountComponent({ purchase: { ...defaultPurchase, vendorId: undefined } })
    const state = wrapper.vm.$.setupState
    expect(state.vendorEmail).toBeUndefined()
  })

  it('vendorEmail returns undefined when no vendorInfo', () => {
    const wrapper = mountComponent({ purchase: { ...defaultPurchase, vendorInfo: undefined } })
    const state = wrapper.vm.$.setupState
    expect(state.vendorEmail).toBeUndefined()
  })

  it('initializeDefaults sets subject from purchase name and displayName', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.initializeDefaults()
    expect(state.formData.manualNotification.subject).toBe('PO-001: Purchase Order 001')
  })

  it('initializeDefaults sets emailIds with vendor email', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.initializeDefaults()
    expect(state.formData.manualNotification.emailIds).toContain('vendor@example.com')
  })

  it('initializeDefaults sets resourceAsAttachment to true', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.initializeDefaults()
    expect(state.formData.manualNotification.resourceAsAttachment).toBe(true)
  })

  it('cancelAction emits update:show false and resets form', async () => {
    const wrapper = mountComponent({ show: true })
    const state = wrapper.vm.$.setupState
    state.cancelAction()
    await nextTick()
    expect(wrapper.emitted('update:show')).toBeTruthy()
    expect(wrapper.emitted('update:show')[0][0]).toBe(false)
  })

  it('handleReset resets formData and sets notify to true', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.notify = false
    state.handleReset()
    expect(state.formData).toEqual({ manualNotification: {} })
    expect(state.notify).toBe(true)
  })

  it('handleSubmit calls createOrderPOApi and emits refresh on success', async () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.initializeDefaults()
    await state.handleSubmit()
    await flushPromises()
    expect(mockCreateOrderPOApi).toHaveBeenCalledWith(
      expect.objectContaining({ manualNotification: expect.any(Object) }),
      defaultPurchase.id
    )
    expect(wrapper.emitted('refresh')).toBeTruthy()
    expect(wrapper.emitted('update:show')[0][0]).toBe(false)
  })

  it('handleSubmit omits manualNotification when empty object', async () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.formData = { orderDate: '2026-01-01', manualNotification: {} }
    await state.handleSubmit()
    await flushPromises()
    const callArg = mockCreateOrderPOApi.mock.calls[0][0]
    expect(callArg.manualNotification).toBeUndefined()
  })

  it('watch show=true calls initializeDefaults', async () => {
    const wrapper = mountComponent({ show: false })
    const state = wrapper.vm.$.setupState
    await wrapper.setProps({ show: true })
    await nextTick()
    expect(state.formData.manualNotification.subject).toBeDefined()
  })
})

// The global FlotoDrawerForm stub renders only the default slot, so the header and
// actions slots — and every field binding — go unexercised.
describe('OrderPoDrawer — form template and watchers', () => {
  const defaultPurchase = {
    id: 1,
    name: 'PO-001',
    displayName: 'Purchase Order 001',
    vendorId: 10,
    vendorInfo: { email: 'vendor@example.com' },
    requiredByTime: '2026-01-31',
  }

  const fieldStub = (name, extraProps = {}) => ({
    name,
    props: { modelValue: { default: undefined }, ...extraProps },
    emits: ['update:modelValue'],
    template: `<div class="${name}"><slot /></div>`,
  })

  const stubs = {
    FlotoDrawerForm: {
      name: 'FlotoDrawerForm',
      props: { open: { type: Boolean, default: false } },
      emits: ['cancel', 'submit'],
      setup(_, { emit }) {
        return {
          doSubmit: () => emit('submit'),
          doHide: () => emit('cancel'),
          processing: false,
        }
      },
      template: `<div>
        <slot name="header" />
        <slot />
        <slot name="actions" :submit="doSubmit" :hide="doHide" :processing="processing" />
      </div>`,
    },
    FlotoFormItem: {
      name: 'FlotoFormItem',
      props: {
        modelValue: { default: undefined },
        label: { type: String, default: undefined },
        rules: { type: String, default: undefined },
        rows: { type: Number, default: undefined },
        placeholder: { type: String, default: undefined },
        type: { type: String, default: undefined },
      },
      emits: ['update:modelValue'],
      template: '<div class="form-item"><slot /></div>',
    },
    FlotoDatePicker: fieldStub('FlotoDatePicker', {
      maxDate: { default: undefined },
      showTime: { type: Boolean, default: true },
    }),
    FlotoTagsPicker: fieldStub('FlotoTagsPicker', { type: { type: String, default: undefined } }),
    FlotoRichEditor: fieldStub('FlotoRichEditor', {
      minRows: { type: Number, default: undefined },
      maxHeight: { type: Number, default: undefined },
      affixToolbar: { type: Boolean, default: true },
      placeholder: { type: String, default: undefined },
      disallowedExtensions: { type: Array, default: () => [] },
    }),
    FlotoAttachment: fieldStub('FlotoAttachment'),
    MCheckbox: {
      name: 'MCheckbox',
      props: { checked: { type: Boolean, default: false } },
      emits: ['update:checked'],
      template: '<label class="checkbox"><slot /></label>',
    },
    MButton: {
      name: 'MButton',
      props: {
        loading: { type: Boolean, default: false },
        variant: { type: String, default: undefined },
      },
      template: '<button><slot /></button>',
    },
    MRow: { name: 'MRow', template: '<div><slot /></div>' },
    MCol: { name: 'MCol', template: '<div><slot /></div>' },
  }

  const mountDrawer = async (props = {}) => {
    const wrapper = shallowMount(OrderPoDrawer, {
      props: { purchase: defaultPurchase, show: true, ...props },
      global: { stubs },
    })
    await nextTick()
    return wrapper
  }

  const stateOf = (wrapper) => wrapper.vm.$.setupState
  const formItemFor = (wrapper, label) =>
    wrapper.findAllComponents({ name: 'FlotoFormItem' }).find((c) => c.props('label') === label)

  beforeEach(() => {
    vi.clearAllMocks()
    mockCreateOrderPOApi.mockResolvedValue({})
  })

  it('renders the order_po header', async () => {
    const wrapper = await mountDrawer()
    expect(wrapper.text()).toContain('order_po')
  })

  it('initializes defaults on mount when opened', async () => {
    const wrapper = await mountDrawer({ show: true })
    expect(stateOf(wrapper).formData.manualNotification).toEqual({
      subject: 'PO-001: Purchase Order 001',
      emailIds: ['vendor@example.com'],
      resourceAsAttachment: true,
    })
  })

  it('leaves defaults uninitialized on mount when closed', async () => {
    const wrapper = await mountDrawer({ show: false })
    expect(stateOf(wrapper).formData.manualNotification).toEqual({})
  })

  describe('order date field', () => {
    it('is required and bounded by the required-by time', async () => {
      const wrapper = await mountDrawer()
      const item = formItemFor(wrapper, 'order_date')
      expect(item.props('rules')).toBe('required|nonzero')
      const picker = wrapper.findComponent({ name: 'FlotoDatePicker' })
      expect(picker.props('maxDate')).toBe('2026-01-31')
      expect(picker.props('showTime')).toBe(false)
    })

    it('writes the picked date back through update:modelValue', async () => {
      const wrapper = await mountDrawer()
      await wrapper.findComponent({ name: 'FlotoDatePicker' }).vm.$emit('update:modelValue', 12345)
      expect(stateOf(wrapper).formData.orderDate).toBe(12345)
    })

    it('writes the date back from the form item itself', async () => {
      const wrapper = await mountDrawer()
      await formItemFor(wrapper, 'order_date').vm.$emit('update:modelValue', 999)
      expect(stateOf(wrapper).formData.orderDate).toBe(999)
    })
  })

  describe('comments field', () => {
    it('is a description-validated textarea', async () => {
      const wrapper = await mountDrawer()
      const item = formItemFor(wrapper, 'comment')
      expect(item.props('rules')).toBe('description')
      expect(item.props('type')).toBe('textarea')
      expect(item.props('rows')).toBe(3)
      expect(item.props('placeholder')).toBe('comment')
    })

    it('writes comments back through update:modelValue', async () => {
      const wrapper = await mountDrawer()
      await formItemFor(wrapper, 'comment').vm.$emit('update:modelValue', 'ship fast')
      expect(stateOf(wrapper).formData.comments).toBe('ship fast')
    })
  })

  describe('notify vendor toggle', () => {
    it('renders the checkbox checked with its label', async () => {
      const wrapper = await mountDrawer()
      const checkbox = wrapper.findComponent({ name: 'MCheckbox' })
      expect(checkbox.props('checked')).toBe(true)
      expect(checkbox.text()).toContain('notify_vendor')
    })

    it('clears the manual notification when unchecked', async () => {
      const wrapper = await mountDrawer()
      await wrapper.findComponent({ name: 'MCheckbox' }).vm.$emit('update:checked', false)
      await nextTick()
      expect(stateOf(wrapper).notify).toBe(false)
      expect(stateOf(wrapper).formData.manualNotification).toEqual({})
    })

    it('hides the notification fields when unchecked', async () => {
      const wrapper = await mountDrawer()
      await wrapper.findComponent({ name: 'MCheckbox' }).vm.$emit('update:checked', false)
      await nextTick()
      expect(formItemFor(wrapper, 'send_to')).toBeUndefined()
      expect(wrapper.findComponent({ name: 'FlotoRichEditor' }).exists()).toBe(false)
    })

    it('restores the defaults when re-checked', async () => {
      const wrapper = await mountDrawer()
      const state = stateOf(wrapper)
      state.notify = false
      await nextTick()
      state.notify = true
      await nextTick()
      expect(state.formData.manualNotification.subject).toBe('PO-001: Purchase Order 001')
      expect(state.formData.manualNotification.emailIds).toEqual(['vendor@example.com'])
    })
  })

  describe('notification fields', () => {
    it('requires at least one recipient and binds the email tag picker', async () => {
      const wrapper = await mountDrawer()
      expect(formItemFor(wrapper, 'send_to').props('rules')).toBe('required')
      const picker = wrapper.findComponent({ name: 'FlotoTagsPicker' })
      expect(picker.props('type')).toBe('email')
      expect(picker.props('modelValue')).toEqual(['vendor@example.com'])
      await picker.vm.$emit('update:modelValue', ['a@b.com'])
      expect(stateOf(wrapper).formData.manualNotification.emailIds).toEqual(['a@b.com'])
    })

    it('writes recipients back from the form item', async () => {
      const wrapper = await mountDrawer()
      await formItemFor(wrapper, 'send_to').vm.$emit('update:modelValue', ['c@d.com'])
      expect(stateOf(wrapper).formData.manualNotification.emailIds).toEqual(['c@d.com'])
    })

    it('requires the subject and writes it back', async () => {
      const wrapper = await mountDrawer()
      const item = formItemFor(wrapper, 'subject')
      expect(item.props('rules')).toBe('required')
      expect(item.props('placeholder')).toBe('subject')
      await item.vm.$emit('update:modelValue', 'New subject')
      expect(stateOf(wrapper).formData.manualNotification.subject).toBe('New subject')
    })

    it('toggles the attachment checkbox', async () => {
      const wrapper = await mountDrawer()
      const checkbox = wrapper
        .findAllComponents({ name: 'MCheckbox' })
        .find((c) => c.text().includes('add_po_as_attachment'))
      expect(checkbox.props('checked')).toBe(true)
      await checkbox.vm.$emit('update:checked', false)
      expect(stateOf(wrapper).formData.manualNotification.resourceAsAttachment).toBe(false)
    })

    it('writes the attachment flag back from its wrapping form item', async () => {
      const wrapper = await mountDrawer()
      const item = wrapper
        .findAllComponents({ name: 'FlotoFormItem' })
        .find((c) => c.props('label') === undefined && c.text().includes('add_po_as_attachment'))
      expect(item).toBeDefined()
      expect(item.props('modelValue')).toBe(true)
      await item.vm.$emit('update:modelValue', false)
      expect(stateOf(wrapper).formData.manualNotification.resourceAsAttachment).toBe(false)
    })

    it('configures the rich editor and writes the email content back', async () => {
      const wrapper = await mountDrawer()
      const editor = wrapper.findComponent({ name: 'FlotoRichEditor' })
      expect(editor.props('minRows')).toBe(5)
      expect(editor.props('maxHeight')).toBe(200)
      expect(editor.props('affixToolbar')).toBe(false)
      expect(editor.props('placeholder')).toBe('email_content')
      expect(editor.props('disallowedExtensions')).toEqual(['video'])
      await editor.vm.$emit('update:modelValue', '<p>hello</p>')
      expect(stateOf(wrapper).formData.manualNotification.emailContent).toBe('<p>hello</p>')
    })

    it('writes the email content back from its form item', async () => {
      const wrapper = await mountDrawer()
      await formItemFor(wrapper, 'email_content').vm.$emit('update:modelValue', '<p>typed</p>')
      expect(stateOf(wrapper).formData.manualNotification.emailContent).toBe('<p>typed</p>')
      expect(stateOf(wrapper).formData.manualNotification.subject).toBe(
        'PO-001: Purchase Order 001'
      )
    })

    // Regression TFS-49309: the required rule must validate email content, not the pre-filled subject
    it('validates the email content field against emailContent, not subject', async () => {
      const wrapper = await mountDrawer()
      const item = formItemFor(wrapper, 'email_content')
      expect(item.props('rules')).toBe('required_html')
      expect(item.props('modelValue')).toBeUndefined()
      await wrapper
        .findComponent({ name: 'FlotoRichEditor' })
        .vm.$emit('update:modelValue', '<p>x</p>')
      expect(formItemFor(wrapper, 'email_content').props('modelValue')).toBe('<p>x</p>')
    })

    it('binds file attachments both ways', async () => {
      const wrapper = await mountDrawer()
      const attachment = wrapper.findComponent({ name: 'FlotoAttachment' })
      await attachment.vm.$emit('update:modelValue', [{ id: 1 }])
      expect(stateOf(wrapper).formData.manualNotification.fileAttachments).toEqual([{ id: 1 }])
      await formItemFor(wrapper, 'attachment').vm.$emit('update:modelValue', [{ id: 2 }])
      expect(stateOf(wrapper).formData.manualNotification.fileAttachments).toEqual([{ id: 2 }])
    })
  })

  describe('subject defaulting', () => {
    it('drops the leading separator when the purchase has no name', async () => {
      const wrapper = await mountDrawer({
        purchase: { id: 1, displayName: 'Only display name' },
      })
      expect(stateOf(wrapper).formData.manualNotification.subject).toBe('Only display name')
    })

    it('produces an empty subject when the purchase has neither name nor display name', async () => {
      const wrapper = await mountDrawer({ purchase: { id: 1 } })
      expect(stateOf(wrapper).formData.manualNotification.subject).toBe('')
    })

    it('omits the vendor email when the purchase has no vendor', async () => {
      const wrapper = await mountDrawer({ purchase: { id: 1, name: 'PO-2' } })
      expect(stateOf(wrapper).formData.manualNotification.emailIds).toEqual([])
    })
  })

  describe('purchase watcher', () => {
    it('re-applies defaults when the purchase changes while open and notifying', async () => {
      const wrapper = await mountDrawer()
      await wrapper.setProps({
        purchase: { ...defaultPurchase, name: 'PO-002', displayName: 'Second' },
      })
      await nextTick()
      expect(stateOf(wrapper).formData.manualNotification.subject).toBe('PO-002: Second')
    })

    it('leaves the form alone when the purchase changes while closed', async () => {
      const wrapper = await mountDrawer({ show: false })
      await wrapper.setProps({ purchase: { ...defaultPurchase, name: 'PO-002' } })
      await nextTick()
      expect(stateOf(wrapper).formData.manualNotification).toEqual({})
    })

    it('leaves the form alone when the purchase changes with notify off', async () => {
      const wrapper = await mountDrawer()
      stateOf(wrapper).notify = false
      await nextTick()
      await wrapper.setProps({ purchase: { ...defaultPurchase, name: 'PO-002' } })
      await nextTick()
      expect(stateOf(wrapper).formData.manualNotification).toEqual({})
    })

    it('applies defaults when the drawer is opened', async () => {
      const wrapper = await mountDrawer({ show: false })
      await wrapper.setProps({ show: true })
      await nextTick()
      expect(stateOf(wrapper).formData.manualNotification.subject).toBe(
        'PO-001: Purchase Order 001'
      )
    })

    it('does not re-apply defaults when the drawer is closed', async () => {
      const wrapper = await mountDrawer({ show: true })
      stateOf(wrapper).formData.manualNotification.subject = 'edited'
      await wrapper.setProps({ show: false })
      await nextTick()
      expect(stateOf(wrapper).formData.manualNotification.subject).toBe('edited')
    })
  })

  describe('actions slot', () => {
    it('submits the order through the save button', async () => {
      const wrapper = await mountDrawer()
      const save = wrapper.findAll('button').find((b) => b.text() === 'save')
      expect(save.exists()).toBe(true)
      await save.trigger('click')
      await flushPromises()
      expect(mockCreateOrderPOApi).toHaveBeenCalledTimes(1)
      expect(mockCreateOrderPOApi.mock.calls[0][1]).toBe(1)
      expect(wrapper.emitted('update:show').at(-1)).toEqual([false])
      expect(wrapper.emitted('refresh')).toHaveLength(1)
    })

    it('cancels through the cancel button', async () => {
      const wrapper = await mountDrawer()
      const cancel = wrapper.findAll('button').find((b) => b.text() === 'cancel')
      await cancel.trigger('click')
      expect(wrapper.emitted('update:show').at(-1)).toEqual([false])
      expect(stateOf(wrapper).notify).toBe(true)
      expect(stateOf(wrapper).formData.manualNotification).toEqual({})
    })

    it('reflects the processing flag on the save button', async () => {
      const wrapper = await mountDrawer()
      const save = wrapper.findAllComponents({ name: 'MButton' })[0]
      expect(save.props('loading')).toBe(false)
    })

    it('passes the drawer open state through', async () => {
      const wrapper = await mountDrawer({ show: true })
      expect(wrapper.findComponent({ name: 'FlotoDrawerForm' }).props('open')).toBe(true)
    })
  })

  describe('submit payload', () => {
    it('includes the manual notification when notifying', async () => {
      const wrapper = await mountDrawer()
      await stateOf(wrapper).handleSubmit()
      expect(mockCreateOrderPOApi.mock.calls[0][0].manualNotification).toEqual({
        subject: 'PO-001: Purchase Order 001',
        emailIds: ['vendor@example.com'],
        resourceAsAttachment: true,
      })
    })

    it('omits the manual notification when the vendor is not notified', async () => {
      const wrapper = await mountDrawer()
      stateOf(wrapper).notify = false
      await nextTick()
      await stateOf(wrapper).handleSubmit()
      expect(mockCreateOrderPOApi.mock.calls[0][0]).not.toHaveProperty('manualNotification')
    })

    it('omits the manual notification when it is missing entirely', async () => {
      const wrapper = await mountDrawer({ show: false })
      const state = stateOf(wrapper)
      // notify must be off first: the notification fields dereference manualNotification
      state.notify = false
      await nextTick()
      state.formData = { orderDate: 5 }
      await nextTick()
      await state.handleSubmit()
      expect(mockCreateOrderPOApi.mock.calls[0][0]).toEqual({ orderDate: 5 })
    })
  })
})
