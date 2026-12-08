import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { ref, h } from 'vue'

// useI18n is globally mocked in setup.js to return key as-is. Override here so
// `tc` is distinguishable from `t` if needed.
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k) => k,
    tc: (k) => `tc:${k}`,
  }),
}))

const isRtlRef = ref(false)
vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({
    isRtl: isRtlRef,
  }),
}))

vi.mock('@/components/color-picker.vue', () => ({
  default: {
    name: 'ColorPicker',
    props: ['modelValue', 'tabindex'],
    emits: ['update:modelValue'],
    render() {
      return h('div', {
        class: 'stub-ColorPicker',
        'data-color': this.modelValue,
      })
    },
  },
}))

import StatusForm from '../status-form.vue'

function findFlotoForm(wrapper) {
  return wrapper.findComponent({ name: 'FlotoForm' })
}

function mountForm(props = {}, slotContent) {
  return mount(StatusForm, {
    props: { moduleName: 'request', ...props },
    slots: slotContent ? { default: slotContent } : undefined,
    global: {
      stubs: {
        MPopover: {
          name: 'MPopover',
          props: ['open', 'placement', 'overlayClassName', 'overlayStyle', 'trigger'],
          emits: ['openChange'],
          template:
            '<div class="stub-MPopover" :data-open="open" :data-placement="placement"><slot name="trigger" /><slot name="content" /></div>',
        },
        FlotoForm: {
          name: 'FlotoForm',
          emits: ['submit'],
          template:
            '<form class="stub-FlotoForm" @submit.prevent="$emit(\'submit\')"><slot /><slot name="submit" /></form>',
        },
        FlotoFormItem: {
          name: 'FlotoFormItem',
          props: ['modelValue', 'rules', 'label', 'placeholder', 'id'],
          emits: ['update:modelValue'],
          template:
            '<div class="stub-FlotoFormItem" :data-id="id" :data-rules="rules" :data-label="label"><slot /></div>',
        },
        MInput: {
          name: 'MInput',
          props: ['modelValue', 'autoFocus', 'placeholder'],
          emits: ['update:modelValue'],
          template: '<input class="stub-MInput" :value="modelValue" :placeholder="placeholder" />',
        },
        MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
        MIcon: { template: '<i></i>' },
        MButton: {
          name: 'MButton',
          props: ['type', 'variant', 'id'],
          template: '<button :id="id" :type="type"><slot /></button>',
        },
      },
    },
  })
}

describe('status-form.vue', () => {
  beforeEach(() => {
    isRtlRef.value = false
  })

  it('initialises status with the default color when no defaultValue is given', () => {
    const wrapper = mountForm()
    const colorStub = wrapper.find('.stub-ColorPicker')
    expect(colorStub.attributes('data-color')).toBe('#a5bad0')
  })

  it('merges defaultValue over the default color', () => {
    const wrapper = mountForm({ defaultValue: { id: 5, name: 'Open', color: '#ff0000' } })
    expect(wrapper.find('.stub-ColorPicker').attributes('data-color')).toBe('#ff0000')
  })

  it('shows the support_portal_name field only when moduleName is request', () => {
    const requestWrapper = mountForm({ moduleName: 'request' })
    const ids = requestWrapper.findAll('.stub-FlotoFormItem').map((w) => w.attributes('data-id'))
    expect(ids).toContain('name-input')
    expect(ids).toContain('support-portal-name-input')

    const problemWrapper = mountForm({ moduleName: 'problem' })
    const problemIds = problemWrapper
      .findAll('.stub-FlotoFormItem')
      .map((w) => w.attributes('data-id'))
    expect(problemIds).toContain('name-input')
    expect(problemIds).not.toContain('support-portal-name-input')
  })

  it('uses bottomLeft popover placement by default and bottomRight when isRtl is true', async () => {
    const wrapper = mountForm()
    expect(wrapper.findComponent({ name: 'MPopover' }).props('placement')).toBe('bottomLeft')

    isRtlRef.value = true
    const rtlWrapper = mountForm()
    expect(rtlWrapper.findComponent({ name: 'MPopover' }).props('placement')).toBe('bottomRight')
  })

  it('opens the popover when MPopover emits openChange(true) and resets form to the default', async () => {
    const wrapper = mountForm({ defaultValue: { color: '#abcdef' } })
    const popover = wrapper.findComponent({ name: 'MPopover' })
    await popover.vm.$emit('openChange', true)
    await wrapper.vm.$nextTick()
    expect(popover.props('open')).toBe(true)
    expect(wrapper.find('.stub-ColorPicker').attributes('data-color')).toBe('#abcdef')
  })

  it('renders an Update label when defaultValue has an id, otherwise Save', () => {
    const create = mountForm({ defaultValue: {} })
    expect(create.find('#save-btn').text()).toBe('save')

    const edit = mountForm({ defaultValue: { id: 1 } })
    expect(edit.find('#save-btn').text()).toBe('update')
  })

  it('emits submit with the form value and closes the popover on FlotoForm submit', async () => {
    const wrapper = mountForm({ defaultValue: { name: 'New' } })
    // Open popover so submit event fires from rendered form
    await wrapper.findComponent({ name: 'MPopover' }).vm.$emit('openChange', true)
    await wrapper.vm.$nextTick()

    const form = findFlotoForm(wrapper)
    await form.vm.$emit('submit')
    await wrapper.vm.$nextTick()

    const submitted = wrapper.emitted('submit')?.[0]?.[0]
    expect(submitted).toMatchObject({ name: 'New' })
    expect(wrapper.findComponent({ name: 'MPopover' }).props('open')).toBe(false)
  })

  it('cancel button (#cancel-btn) closes the popover without clearing the required fields', async () => {
    const wrapper = mountForm({ defaultValue: { id: 9, name: 'X' } })
    await wrapper.findComponent({ name: 'MPopover' }).vm.$emit('openChange', true)
    await wrapper.vm.$nextTick()
    await wrapper.find('#cancel-btn').trigger('click')
    expect(wrapper.findComponent({ name: 'MPopover' }).props('open')).toBe(false)
    // hide() must NOT empty the required-bound name — doing so failed `required` and flashed
    // "field is required" errors before the popover closed.
    expect(wrapper.vm.$.setupState.formValue.name).toBe('X')
  })

  it('resets the form on the next open, discarding cancelled input', async () => {
    const wrapper = mountForm({ defaultValue: {} })
    const popover = wrapper.findComponent({ name: 'MPopover' })
    await popover.vm.$emit('openChange', true)
    await wrapper.vm.$nextTick()
    // User typed a name, then cancelled.
    wrapper.vm.$.setupState.formValue = { name: 'rr', color: '#a5bad0' }
    await wrapper.vm.$nextTick()
    await wrapper.find('#cancel-btn').trigger('click')
    // Reopening resets to a clean add form (handleOpenChange), so no stale value leaks.
    await popover.vm.$emit('openChange', true)
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.$.setupState.formValue.name).toBeUndefined()
    expect(wrapper.vm.$.setupState.formValue.color).toBe('#a5bad0')
  })

  it('emits update with merged status when ColorPicker emits update:modelValue', async () => {
    const wrapper = mountForm({ defaultValue: { id: 5, name: 'A' } })
    await wrapper.findComponent({ name: 'MPopover' }).vm.$emit('openChange', true)
    await wrapper.vm.$nextTick()

    const picker = wrapper.findComponent({ name: 'ColorPicker' })
    await picker.vm.$emit('update:modelValue', '#123456')
    await wrapper.vm.$nextTick()

    const updated = wrapper.emitted('update')?.[0]?.[0]
    expect(updated).toMatchObject({ color: '#123456' })
  })

  describe('template binding keys', () => {
    it('binds rules="required|short_text" on the name field', () => {
      const wrapper = mountForm()
      const nameField = wrapper
        .findAll('.stub-FlotoFormItem')
        .find((w) => w.attributes('data-id') === 'name-input')
      expect(nameField.attributes('data-rules')).toBe('required|short_text')
    })

    it('uses tc(technician_portal_name) label when moduleName=request', () => {
      const wrapper = mountForm({ moduleName: 'request' })
      const nameField = wrapper
        .findAll('.stub-FlotoFormItem')
        .find((w) => w.attributes('data-id') === 'name-input')
      expect(nameField.attributes('data-label')).toContain('technician_portal_name')
    })

    it('uses t(name) label when moduleName is non-request', () => {
      const wrapper = mountForm({ moduleName: 'problem' })
      const nameField = wrapper
        .findAll('.stub-FlotoFormItem')
        .find((w) => w.attributes('data-id') === 'name-input')
      expect(nameField.attributes('data-label')).toBe('name')
    })
  })
  describe('v-model bindings', () => {
    const openForm = async (props = {}) => {
      const wrapper = mountForm(props)
      await wrapper.findComponent({ name: 'MPopover' }).vm.$emit('openChange', true)
      await wrapper.vm.$nextTick()
      return wrapper
    }

    const findById = (wrapper, id) =>
      wrapper.findAllComponents({ name: 'FlotoFormItem' }).find((c) => c.props('id') === id)

    it('name FlotoFormItem: update:modelValue writes formValue.name and reaches the submit payload', async () => {
      const wrapper = await openForm()
      await findById(wrapper, 'name-input').vm.$emit('update:modelValue', 'In Progress')
      expect(wrapper.vm.$.setupState.formValue.name).toBe('In Progress')
      await wrapper.find('.stub-FlotoForm').trigger('submit')
      expect(wrapper.emitted('submit')[0][0]).toMatchObject({ name: 'In Progress' })
    })

    it('name MInput: update:modelValue writes the same formValue.name field', async () => {
      const wrapper = await openForm()
      const inputs = wrapper.findAllComponents({ name: 'MInput' })
      await inputs[0].vm.$emit('update:modelValue', 'Awaiting Approval')
      expect(wrapper.vm.$.setupState.formValue.name).toBe('Awaiting Approval')
    })

    it('support-portal FlotoFormItem: update:modelValue writes formValue.supportPortalStatusName', async () => {
      const wrapper = await openForm({ moduleName: 'request' })
      await findById(wrapper, 'support-portal-name-input').vm.$emit('update:modelValue', 'Working')
      expect(wrapper.vm.$.setupState.formValue.supportPortalStatusName).toBe('Working')
    })

    it('support-portal MInput: update:modelValue writes the same supportPortalStatusName field', async () => {
      const wrapper = await openForm({ moduleName: 'request' })
      const inputs = wrapper.findAllComponents({ name: 'MInput' })
      await inputs[1].vm.$emit('update:modelValue', 'Being handled')
      expect(wrapper.vm.$.setupState.formValue.supportPortalStatusName).toBe('Being handled')
    })

    it('ColorPicker: update:modelValue writes formValue.color and reaches the submit payload', async () => {
      const wrapper = await openForm()
      await wrapper.findComponent({ name: 'ColorPicker' }).vm.$emit('update:modelValue', '#ff0000')
      expect(wrapper.vm.$.setupState.formValue.color).toBe('#ff0000')
      await wrapper.find('.stub-FlotoForm').trigger('submit')
      expect(wrapper.emitted('submit')[0][0]).toMatchObject({ color: '#ff0000' })
    })

    it('support-portal fields are absent for non-request modules', async () => {
      const wrapper = await openForm({ moduleName: 'problem' })
      expect(findById(wrapper, 'support-portal-name-input')).toBeUndefined()
    })
  })
})
