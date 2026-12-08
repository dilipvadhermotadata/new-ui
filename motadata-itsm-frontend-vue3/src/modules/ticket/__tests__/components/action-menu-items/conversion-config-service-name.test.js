import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'

// conversion-config.test.js stubs the picker with no exposed data, so the
// service-name resolution and the per-checkbox write-back never run.

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))

const SERVICES = [
  { key: 1, text: 'Laptop request' },
  { key: 2, text: 'Access request' },
]

vi.mock('@/components/data-picker/service-catalog-picker.vue', () => ({
  default: {
    name: 'ServiceCatalogPicker',
    props: ['modelValue', 'asInput', 'status', 'allowClear', 'excludeIds'],
    emits: ['update:modelValue', 'serviceCatalogSelected'],
    data: () => ({ loadedServiceCatalog: [] }),
    expose: ['loadedServiceCatalog'],
    template: '<div class="service-picker" />',
  },
}))

import ConversionConfig from '../../../components/action-menu-items/conversion/conversion-config.vue'

const stubs = {
  MRow: { name: 'MRow', template: '<div><slot /></div>' },
  MCol: { name: 'MCol', template: '<div><slot /></div>' },
  FlotoFormItem: {
    name: 'FlotoFormItem',
    props: ['modelValue', 'label', 'rules', 'validationLabel'],
    emits: ['update:modelValue'],
    template: '<div class="form-item"><slot /></div>',
  },
  MCheckbox: {
    name: 'MCheckbox',
    props: ['checked'],
    emits: ['change'],
    template: '<label class="checkbox"><slot /></label>',
  },
}

const mountConfig = (props = {}) =>
  mount(ConversionConfig, {
    props: { value: {}, conversionType: 'inc_to_sr', ...props },
    global: { stubs },
  })

const st = (w) => w.vm.$.setupState
const picker = (w) => w.findComponent({ name: 'ServiceCatalogPicker' })
const boxes = (w) => w.findAllComponents({ name: 'MCheckbox' })

beforeEach(() => vi.clearAllMocks())

describe('ConversionConfig — service selection', () => {
  it('records the chosen service name alongside its id', async () => {
    const value = { serviceCatalogId: 1 }
    const w = mountConfig({ conversionType: 'sr_to_sr', value })
    await picker(w).vm.$emit('serviceCatalogSelected', { key: 2, text: 'Access request' })
    expect(value.serviceCatalogName).toBe('Access request')
  })

  it('clears the name when the selection is cleared', async () => {
    const value = { serviceCatalogId: 1, serviceCatalogName: 'Laptop request' }
    const w = mountConfig({ conversionType: 'sr_to_sr', value })
    await picker(w).vm.$emit('serviceCatalogSelected', null)
    expect(value.serviceCatalogName).toBe('')
  })

  it('clears the name for a selection with no label', async () => {
    const value = { serviceCatalogId: 1 }
    const w = mountConfig({ conversionType: 'sr_to_sr', value })
    await picker(w).vm.$emit('serviceCatalogSelected', { key: 2 })
    expect(value.serviceCatalogName).toBe('')
  })

  it('excludes the current service from the change-service picker', () => {
    const w = mountConfig({ conversionType: 'sr_to_sr', currentServiceCatalogId: 1 })
    expect(picker(w).props('excludeIds')).toEqual([1])
  })

  it('excludes nothing when there is no current service', () => {
    const w = mountConfig({ conversionType: 'sr_to_sr' })
    expect(picker(w).props('excludeIds')).toEqual([])
  })

  it('only offers published services', () => {
    expect(picker(mountConfig({ conversionType: 'sr_to_sr' })).props('status')).toBe('published')
  })
})

describe('ConversionConfig — original service name', () => {
  const withServices = async (props, services = SERVICES) => {
    const w = mountConfig({ conversionType: 'sr_to_sr', ...props })
    picker(w).vm.loadedServiceCatalog = services
    await nextTick()
    await nextTick()
    return w
  }

  it('resolves the original service name once the picker has loaded', async () => {
    const value = { serviceCatalogId: 2 }
    await withServices({ value, currentServiceCatalogId: 1 })
    expect(value.originalServiceCatalogName).toBe('Laptop request')
  })

  it('leaves the name unset when the current service is not in the list', async () => {
    const value = {}
    await withServices({ value, currentServiceCatalogId: 99 })
    expect(value.originalServiceCatalogName).toBeUndefined()
  })

  it('does nothing without a current service', async () => {
    const value = {}
    await withServices({ value })
    expect(value.originalServiceCatalogName).toBeUndefined()
  })

  it('does nothing while the picker has loaded nothing', async () => {
    const value = {}
    await withServices({ value, currentServiceCatalogId: 1 }, [])
    expect(value.originalServiceCatalogName).toBeUndefined()
  })

  it('falls back to an empty name for a service with no label', async () => {
    const value = {}
    await withServices({ value, currentServiceCatalogId: 1 }, [{ key: 1 }])
    expect(value.originalServiceCatalogName).toBe('')
  })
})

describe('ConversionConfig — change-service layout', () => {
  it('offers every reset option once a service is chosen', () => {
    const w = mountConfig({ conversionType: 'sr_to_sr', value: { serviceCatalogId: 2 } })
    expect(boxes(w)).toHaveLength(5)
  })

  it('offers none until a service is chosen', () => {
    const w = mountConfig({ conversionType: 'sr_to_sr', value: {} })
    expect(boxes(w)).toHaveLength(0)
  })

  it('emits a whole new value when overwrite is toggled', async () => {
    const w = mountConfig({ conversionType: 'sr_to_sr', value: { serviceCatalogId: 2 } })
    await boxes(w)[0].vm.$emit('change', true)
    expect(w.emitted('update:value')[0][0]).toMatchObject({
      serviceCatalogId: 2,
      overwriteExistingData: true,
    })
  })

  it.each([
    [1, 'removePreviousTasks'],
    [2, 'removeRelations'],
    [3, 'removeApprovalDetails'],
    [4, 'removeDigitalSignatureDetails'],
  ])('writes checkbox %i straight onto the value as %s', async (index, field) => {
    const value = { serviceCatalogId: 2 }
    const w = mountConfig({ conversionType: 'sr_to_sr', value })
    await boxes(w)[index].vm.$emit('change', true)
    expect(value[field]).toBe(true)
  })

  it('reflects the flags already set on the value', () => {
    const w = mountConfig({
      conversionType: 'sr_to_sr',
      value: { serviceCatalogId: 2, overwriteExistingData: true, removeRelations: true },
    })
    expect(boxes(w)[0].props('checked')).toBe(true)
    expect(boxes(w)[2].props('checked')).toBe(true)
    expect(boxes(w)[1].props('checked')).toBeFalsy()
  })
})

describe('ConversionConfig — standard layout', () => {
  it('asks for a service when converting an incident to a request', () => {
    const w = mountConfig({ conversionType: 'inc_to_sr' })
    expect(picker(w).exists()).toBe(true)
    expect(boxes(w)).toHaveLength(0)
  })

  it('reveals the reset options once that service is chosen', () => {
    const w = mountConfig({ conversionType: 'inc_to_sr', value: { serviceCatalogId: 2 } })
    expect(boxes(w)).toHaveLength(5)
  })

  // One fewer than the service-request direction: there is no previous-task
  // reset to offer when the target is an incident.
  it('asks for no service when converting a request to an incident', () => {
    const w = mountConfig({ conversionType: 'sr_to_inc' })
    expect(picker(w).exists()).toBe(false)
    expect(boxes(w)).toHaveLength(4)
  })

  it('offers no previous-task reset when converting to an incident', () => {
    const w = mountConfig({ conversionType: 'sr_to_inc' })
    expect(w.find('#remove_previous_tasks').exists()).toBe(false)
  })

  it('offers the previous-task reset when converting to a request', () => {
    const w = mountConfig({ conversionType: 'inc_to_sr', value: { serviceCatalogId: 2 } })
    expect(w.find('#remove_previous_tasks').exists()).toBe(true)
  })

  it('emits a whole new value when overwrite is toggled', async () => {
    const w = mountConfig({ conversionType: 'sr_to_inc', value: { a: 1 } })
    await w.findAllComponents({ name: 'MCheckbox' })[0].vm.$emit('change', true)
    expect(w.emitted('update:value')[0][0]).toEqual({ a: 1, overwriteExistingData: true })
  })

  it('emits the replacement value when the form model is reassigned', async () => {
    const w = mountConfig({ conversionType: 'sr_to_inc' })
    st(w).formValue = { serviceCatalogId: 7 }
    await nextTick()
    expect(w.emitted('update:value')[0][0]).toEqual({ serviceCatalogId: 7 })
  })
})
