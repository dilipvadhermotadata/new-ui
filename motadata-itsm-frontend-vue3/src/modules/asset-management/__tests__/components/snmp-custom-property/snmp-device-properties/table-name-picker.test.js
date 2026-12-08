import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount, flushPromises } from '@vue/test-utils'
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
vi.mock('@/modules/asset-management/api/snmp-properties-api', () => ({
  getSnmpPropertyApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
}))

import TableNamePicker from '@/modules/asset-management/components/snmp-custom-property/snmp-device-properties/table-name-picker.vue'

describe('TableNamePicker', () => {
  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(TableNamePicker, {
      props: { parentId: 1 },
      global: { plugins: [createPinia()] },
    })
  })

  it('mounts without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('tables starts empty', () => {
    expect(wrapper.vm.tables).toEqual([])
  })

  it('loading starts false', () => {
    expect(wrapper.vm.loading).toBe(false)
  })

  it('handleChange emits update:modelValue', () => {
    wrapper.vm.handleChange('tableA')
    expect(wrapper.emitted('update:modelValue')).toBeDefined()
    expect(wrapper.emitted('update:modelValue')[0][0]).toBe('tableA')
  })

  it('handleSelect emits update:modelValue', () => {
    wrapper.vm.handleSelect('tableB')
    expect(wrapper.emitted('update:modelValue')[0][0]).toBe('tableB')
  })
})

describe('TableNamePicker - autocomplete behaviour', () => {
  const AutoStub = {
    name: 'MAutoComplete',
    props: ['value', 'loading', 'disabled', 'size', 'placeholder'],
    emits: ['change', 'select', 'search', 'pressEnter'],
    setup:
      (_, { slots }) =>
      () =>
        slots.options?.(),
  }
  const OptionStub = {
    name: 'MSelectOption',
    props: ['tableName'],
    template: '<li class="opt"><slot /></li>',
  }
  const build = (props = {}) =>
    mount(TableNamePicker, {
      props: { parentId: 7, ...props },
      global: {
        plugins: [createPinia()],
        stubs: { MAutoComplete: AutoStub, MSelectOption: OptionStub },
      },
    })
  const auto = (w) => w.findComponent(AutoStub)

  beforeEach(async () => {
    const { getSnmpPropertyApi } =
      await import('@/modules/asset-management/api/snmp-properties-api')
    getSnmpPropertyApi.mockReset()
    getSnmpPropertyApi.mockResolvedValue({ items: [], total: 0 })
  })

  it('passes the model value, placeholder and disabled flag to the autocomplete', () => {
    const w = build({ modelValue: 'ifTable', disabled: true })
    expect(auto(w).props('value')).toBe('ifTable')
    expect(auto(w).props('placeholder')).toBe('search_table')
    expect(auto(w).props('disabled')).toBe(true)
  })

  it('re-emits pressEnter', () => {
    const w = build()
    auto(w).vm.$emit('pressEnter')
    expect(w.emitted('pressEnter')).toHaveLength(1)
  })

  it('search loads unique tables, renders options and clears loading', async () => {
    const { getSnmpPropertyApi } =
      await import('@/modules/asset-management/api/snmp-properties-api')
    getSnmpPropertyApi.mockResolvedValue({
      items: [{ tableName: 'a' }, { tableName: 'a' }, { tableName: 'b' }],
    })
    const w = build()
    auto(w).vm.$emit('search', 'a')
    expect(w.vm.loading).toBe(true)
    await flushPromises()
    expect(getSnmpPropertyApi).toHaveBeenCalledWith(7, { tableName: 'a' })
    expect(w.vm.loading).toBe(false)
    expect(w.vm.tables.map((t) => t.tableName)).toEqual(['a', 'b'])
    expect(w.vm.tables[0]).toMatchObject({ name: 'a', key: 'a', text: 'a' })
    expect(w.findAll('.opt').map((o) => o.text())).toEqual(['a', 'b'])
  })

  it('select and change emit the value and remember a known table', async () => {
    const { getSnmpPropertyApi } =
      await import('@/modules/asset-management/api/snmp-properties-api')
    getSnmpPropertyApi.mockResolvedValue({ items: [{ tableName: 'a' }] })
    const w = build()
    auto(w).vm.$emit('search', 'a')
    await flushPromises()
    auto(w).vm.$emit('select', 'a')
    expect(w.emitted('update:modelValue').at(-1)).toEqual(['a'])
    expect(w.vm.selectedItem.tableName).toBe('a')
    auto(w).vm.$emit('change', 'a')
    expect(w.vm.selectedItem.tableName).toBe('a')
  })

  it('change to a different or empty value clears the remembered table', async () => {
    const { getSnmpPropertyApi } =
      await import('@/modules/asset-management/api/snmp-properties-api')
    getSnmpPropertyApi.mockResolvedValue({ items: [{ tableName: 'a' }] })
    const w = build()
    auto(w).vm.$emit('search', 'a')
    await flushPromises()
    auto(w).vm.$emit('select', 'a')
    auto(w).vm.$emit('change', 'zzz')
    expect(w.vm.selectedItem).toBeUndefined()
    expect(w.emitted('update:modelValue').at(-1)).toEqual(['zzz'])
    auto(w).vm.$emit('select', 'a')
    auto(w).vm.$emit('change', '')
    expect(w.vm.selectedItem).toBeUndefined()
  })

  it('select of an unknown value emits without remembering it', () => {
    const w = build()
    auto(w).vm.$emit('select', 'nope')
    expect(w.emitted('update:modelValue')[0]).toEqual(['nope'])
    expect(w.vm.selectedItem).toBeUndefined()
  })
})
