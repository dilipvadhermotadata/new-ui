/**
 * Test type: Component
 * Covers: components/attachment-drawer.vue — type-driven fields, reset on open,
 * submit payload merging new files onto the existing slot
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/components/view-mode-toggle.vue', () => ({
  default: {
    name: 'ViewModeToggle',
    props: ['modelValue', 'options', 'showLabels'],
    emits: ['update:modelValue'],
    template: '<div class="toggle-stub" />',
  },
}))

import AttachmentDrawer from '../attachment-drawer.vue'

const RESOURCE = {
  id: 1,
  licenseAttachment: [{ refFileName: 'l1', realName: 'a.pdf' }],
  invoiceDate: 100,
  invoiceAttachment: [{ refFileName: 'i1', realName: 'b.pdf' }],
  purchaseOrderDate: 200,
  purchaseOrderAttachment: [],
}

function mountDrawer(props = {}) {
  return mount(AttachmentDrawer, {
    props: { open: true, resource: RESOURCE, updateApi: vi.fn().mockResolvedValue({}), ...props },
    global: {
      stubs: {
        FlotoDrawerForm: {
          emits: ['submit', 'cancel'],
          template:
            '<div><slot name="header" /><slot /><slot name="actions" :submit="() => $emit(\'submit\')" :hide="() => $emit(\'cancel\')" /></div>',
        },
        FlotoFormItem: { props: ['label'], template: '<div class="item"><slot /></div>' },
        FlotoDatePicker: {
          props: ['modelValue'],
          template: '<input class="date-stub" :value="modelValue" />',
        },
        FlotoAttachment: {
          name: 'FlotoAttachment',
          props: ['modelValue', 'allowedExtensions'],
          template: '<div class="files-stub" />',
        },
        MButton: { template: '<button v-bind="$attrs"><slot /></button>' },
      },
    },
  })
}

describe('AttachmentDrawer', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('offers the three types and shows a date only for invoice / purchase order', async () => {
    const w = mountDrawer({ initialType: 'license_file' })
    const toggle = w.findComponent({ name: 'ViewModeToggle' })
    expect(toggle.props('options').map((o) => o.value)).toEqual([
      'license_file',
      'invoice',
      'purchase_order',
    ])
    expect(w.find('.date-stub').exists()).toBe(false)
    toggle.vm.$emit('update:modelValue', 'invoice')
    await w.vm.$nextTick()
    expect(w.find('.date-stub').element.value).toBe('100')
    expect(w.findComponent({ name: 'FlotoAttachment' }).props('allowedExtensions')).toEqual([
      'jpg',
      'png',
      'pdf',
    ])
  })

  it('appends the new files to the existing slot and sends the date, then closes', async () => {
    const updateApi = vi.fn().mockResolvedValue({})
    const w = mountDrawer({ updateApi, initialType: 'invoice' })
    w.vm.files = [{ refFileName: 'i9', realName: 'new.pdf' }]
    w.vm.date = 300
    await w.find('button').trigger('click')
    await Promise.resolve()
    expect(updateApi).toHaveBeenCalledWith({
      invoiceAttachment: [
        { refFileName: 'i1', realName: 'b.pdf' },
        { refFileName: 'i9', realName: 'new.pdf' },
      ],
      invoiceDate: 300,
    })
    await w.vm.$nextTick()
    expect(w.emitted('update:open')).toEqual([[false]])
  })

  it('starts clean on every open, on the type the tab passes', async () => {
    const w = mountDrawer({ open: false, initialType: 'purchase_order' })
    w.vm.files = [{ refFileName: 'x' }]
    await w.setProps({ open: true })
    expect(w.vm.type).toBe('purchase_order')
    expect(w.vm.files).toEqual([])
    expect(w.vm.date).toBe(200)
  })
})
