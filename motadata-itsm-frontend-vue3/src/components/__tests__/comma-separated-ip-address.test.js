import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { ref } from 'vue'

const { auth } = vi.hoisted(() => ({ auth: {} }))

vi.mock('@constants', () => ({
  default: { SINGLE_COLUMN: 'single_column' },
}))

vi.mock('@/state/auth/helpers', async () => {
  const { ref } = await import('vue')
  auth.isRtl = ref(false)
  return { useAuthComputed: vi.fn(() => auth) }
})

vi.mock('@components/import-csv/import-csv-container.vue', () => ({
  default: {
    name: 'ImportCsvContainer',
    props: ['moduleName', 'fieldType', 'submitButtonText', 'additionalParams'],
    emits: ['imported'],
    template:
      '<div class="stub-ImportCsvContainer"><slot name="title" /><slot name="trigger" :open="open" /></div>',
    setup() {
      return { open: vi.fn() }
    },
  },
}))

import CommaSeparatedIpAddress from '../comma-separated-ip-address.vue'
import ImportCsvContainer from '@components/import-csv/import-csv-container.vue'

// FlotoFormItem is a global stub with no declared props, so it is overridden
// locally to read props and to emit the `update` event the source listens for.
const FormItemStub = {
  name: 'FlotoFormItem',
  props: ['modelValue', 'rules', 'label', 'type', 'disabled', 'rows', 'placeholder'],
  emits: ['update', 'update:modelValue'],
  template: '<div class="stub-FlotoFormItem" />',
}

const factory = (props = {}, attrs = {}) =>
  mount(CommaSeparatedIpAddress, {
    props: { label: 'ip_address', placeholder: 'enter_ips', ...props },
    attrs,
    global: { stubs: { FlotoFormItem: FormItemStub } },
  })

const formItemOf = (w) => w.findComponent(FormItemStub)
const importerOf = (w) => w.findComponent(ImportCsvContainer)

describe('CommaSeparatedIpAddress', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    auth.isRtl = ref(false)
  })

  describe('rendering', () => {
    it('mounts without error', () => {
      expect(factory().exists()).toBe(true)
    })

    it('is named CommaSeparatedIpAddress and does not inherit attrs on the root', () => {
      expect(CommaSeparatedIpAddress.name).toBe('CommaSeparatedIpAddress')
      expect(CommaSeparatedIpAddress.inheritAttrs).toBe(false)
    })

    it('renders the textarea form item', () => {
      expect(formItemOf(factory()).exists()).toBe(true)
      expect(formItemOf(factory()).props('type')).toBe('textarea')
    })

    it('passes label, placeholder and rows down', () => {
      const item = formItemOf(factory({ rows: 8 }))
      expect(item.props('label')).toBe('ip_address')
      expect(item.props('placeholder')).toBe('enter_ips')
      expect(item.props('rows')).toBe(8)
    })

    it('defaults to five rows', () => {
      expect(formItemOf(factory()).props('rows')).toBe(5)
    })

    it('passes validation rules through', () => {
      expect(formItemOf(factory({ rules: 'required' })).props('rules')).toBe('required')
    })

    it('leaves rules undefined by default', () => {
      expect(formItemOf(factory()).props('rules')).toBeUndefined()
    })

    it('forwards the model value down', () => {
      expect(formItemOf(factory({ modelValue: ['10.0.0.1'] })).props('modelValue')).toEqual([
        '10.0.0.1',
      ])
    })

    it('defaults the model value to an empty array', () => {
      expect(formItemOf(factory()).props('modelValue')).toEqual([])
    })

    it('forwards extra attributes onto the form item', () => {
      expect(formItemOf(factory({}, { 'data-testid': 'ips' })).attributes('data-testid')).toBe(
        'ips'
      )
    })
  })

  describe('the import affordance', () => {
    it('is shown when the field is editable', () => {
      expect(importerOf(factory()).exists()).toBe(true)
    })

    it('is hidden when the field is disabled', () => {
      expect(importerOf(factory({ disabled: true })).exists()).toBe(false)
    })

    it('still renders the form item when disabled', () => {
      const wrapper = factory({ disabled: true })
      expect(formItemOf(wrapper).exists()).toBe(true)
      expect(formItemOf(wrapper).props('disabled')).toBe(true)
    })

    it('imports a single column of ip addresses', () => {
      const importer = importerOf(factory())
      expect(importer.props('moduleName')).toBe('single_column')
      expect(importer.props('fieldType')).toBe('ip_address')
      expect(importer.props('additionalParams')).toEqual({ fieldType: 'ip_address' })
    })

    it('labels the submit button with the save key', () => {
      expect(importerOf(factory()).props('submitButtonText')).toBe('save')
    })

    it('renders the trigger with the import label key', () => {
      const wrapper = factory()
      expect(wrapper.find('#import-btn').exists()).toBe(true)
      expect(wrapper.text()).toContain('import_label')
    })
  })

  describe('right-to-left placement', () => {
    it('pins the importer to the right in ltr', () => {
      const style = importerOf(factory()).attributes('style')
      expect(style).toContain('right: 0')
      expect(style).not.toContain('left: 0')
    })

    it('pins the importer to the left in rtl', () => {
      auth.isRtl = ref(true)
      const style = importerOf(factory()).attributes('style')
      expect(style).toContain('left: 0')
      expect(style).not.toContain('right: 0')
    })

    it('keeps the importer above the field in both directions', () => {
      expect(importerOf(factory()).attributes('style')).toContain('z-index: 9')
      auth.isRtl = ref(true)
      expect(importerOf(factory()).attributes('style')).toContain('z-index: 9')
    })
  })

  describe('editing the field', () => {
    it('re-emits the textarea update as update:modelValue', async () => {
      const wrapper = factory()
      formItemOf(wrapper).vm.$emit('update', '10.0.0.1, 10.0.0.2')
      await wrapper.vm.$nextTick()
      expect(wrapper.emitted('update:modelValue')[0]).toEqual(['10.0.0.1, 10.0.0.2'])
    })

    it('forwards a cleared field unchanged', async () => {
      const wrapper = factory({ modelValue: ['10.0.0.1'] })
      formItemOf(wrapper).vm.$emit('update', '')
      await wrapper.vm.$nextTick()
      expect(wrapper.emitted('update:modelValue')[0]).toEqual([''])
    })

    it('ignores the form item emitting update:modelValue directly', async () => {
      const wrapper = factory()
      formItemOf(wrapper).vm.$emit('update:modelValue', 'ignored')
      await wrapper.vm.$nextTick()
      expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    })
  })

  describe('importing from csv', () => {
    // NOTE: modelValue is declared `type: Array`, but the import handler emits
    // options.join(', ') -- a String. Asserted as it actually behaves.
    it('emits the imported options joined into a comma separated string', async () => {
      const wrapper = factory()
      importerOf(wrapper).vm.$emit('imported', { options: ['10.0.0.1', '10.0.0.2'] })
      await wrapper.vm.$nextTick()
      expect(wrapper.emitted('update:modelValue')[0]).toEqual(['10.0.0.1, 10.0.0.2'])
      expect(typeof wrapper.emitted('update:modelValue')[0][0]).toBe('string')
    })

    it('emits a single value for a one-row import', async () => {
      const wrapper = factory()
      importerOf(wrapper).vm.$emit('imported', { options: ['10.0.0.1'] })
      await wrapper.vm.$nextTick()
      expect(wrapper.emitted('update:modelValue')[0]).toEqual(['10.0.0.1'])
    })

    it('emits an empty string for an empty import', async () => {
      const wrapper = factory()
      importerOf(wrapper).vm.$emit('imported', { options: [] })
      await wrapper.vm.$nextTick()
      expect(wrapper.emitted('update:modelValue')[0]).toEqual([''])
    })
  })
})
