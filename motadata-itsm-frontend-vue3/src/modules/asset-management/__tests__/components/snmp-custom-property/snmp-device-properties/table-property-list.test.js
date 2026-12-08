import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount, flushPromises } from '@vue/test-utils'
import { h } from 'vue'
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
vi.mock(
  '@/modules/asset-management/components/snmp-custom-property/snmp-device-properties/table-property-form.vue',
  () => ({
    default: {
      name: 'TablePropertyForm',
      props: ['type', 'deviceId'],
      emits: ['refresh'],
      template: '<div />',
    },
  })
)
vi.mock(
  '@/modules/asset-management/components/snmp-custom-property/snmp-device-properties/scalar-property-form.vue',
  () => ({
    default: {
      name: 'ScalarPropertyForm',
      props: ['formData'],
      template: '<div class="scalar" />',
    },
  })
)
vi.mock(
  '@/modules/asset-management/components/snmp-custom-property/snmp-device-properties/tabular-property-table.vue',
  () => ({
    default: {
      name: 'TabularPropertyTable',
      props: ['deviceId', 'items', 'edit', 'remove', 'bulkRemove'],
      emits: ['refresh'],
      template: '<div class="tab-table" />',
    },
  })
)
vi.mock(
  '@/modules/asset-management/components/snmp-custom-property/snmp-device-properties/../../../api/snmp-properties-api',
  () => ({
    getSnmpPropertyApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
    deleteSnmpPropertyApi: vi.fn(() => Promise.resolve()),
    updateSnmpPropertyApi: vi.fn(() => Promise.resolve({})),
    createSnmpPropertyApi: vi.fn(() => Promise.resolve({})),
    bulkDeleteSnmpPropertiesApi: vi.fn(() => Promise.resolve()),
    bulkCreateSnmpPropertyApi: vi.fn(() => Promise.resolve()),
  })
)

import TablePropertyList from '@/modules/asset-management/components/snmp-custom-property/snmp-device-properties/table-property-list.vue'

describe('TablePropertyList', () => {
  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(TablePropertyList, {
      props: { deviceId: 1, type: 'table_property' },
      global: { plugins: [createPinia()] },
    })
  })

  it('mounts without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('renders FlotoCrudContainer', () => {
    expect(wrapper.findComponent({ name: 'FlotoCrudContainer' }).exists()).toBe(true)
  })

  it('accepts deviceId and type props', () => {
    expect(wrapper.props('deviceId')).toBe(1)
    expect(wrapper.props('type')).toBe('table_property')
  })

  it('handleBulkRemove calls bulkDeleteSnmpPropertiesApi', async () => {
    const { bulkDeleteSnmpPropertiesApi } =
      await import('@/modules/asset-management/components/snmp-custom-property/snmp-device-properties/../../../api/snmp-properties-api')
    wrapper.vm.listRef = { refresh: vi.fn() }
    await wrapper.vm.handleBulkRemove([{ id: 1 }, { id: 2 }])
    expect(bulkDeleteSnmpPropertiesApi).toHaveBeenCalledWith([1, 2])
  })
})

describe('TablePropertyList slots', () => {
  const refreshSpy = vi.fn()
  const fns = { submit: vi.fn(), cancel: vi.fn(), edit: vi.fn(), remove: vi.fn() }
  const makeCrud = (items) => ({
    name: 'FlotoCrudContainer',
    methods: { refresh: refreshSpy },
    render() {
      const scope = { ...fns, item: { id: 3 }, processing: false, items }
      return h(
        'div',
        Object.entries(this.$slots).map(([n, slot]) => h('div', { 'data-slot': n }, slot(scope)))
      )
    },
  })
  const mountIt = (items = [{ id: 1 }]) =>
    mount(TablePropertyList, {
      props: { deviceId: 9, type: 'table_property' },
      global: {
        plugins: [createPinia()],
        stubs: {
          FlotoCrudContainer: makeCrud(items),
          MButton: {
            emits: ['click'],
            template: '<button @click="$emit(\'click\')"><slot /></button>',
          },
        },
      },
    })
  let api
  beforeEach(async () => {
    vi.clearAllMocks()
    api =
      await import('@/modules/asset-management/components/snmp-custom-property/snmp-device-properties/../../../api/snmp-properties-api')
  })

  it('renders header, form and the add/update + cancel actions', async () => {
    const w = mountIt()
    expect(w.find('[data-slot="form-header"]').text()).toBe('value_table_property')
    expect(w.find('.scalar').exists()).toBe(true)
    expect(w.find('#update-add-btn').text()).toBe('update')
    await w.find('#update-add-btn').trigger('click')
    await w.find('#cancel-btn').trigger('click')
    expect(fns.submit).toHaveBeenCalled()
    expect(fns.cancel).toHaveBeenCalled()
  })

  it('passes list items, edit and remove into the tabular table and refreshes on its event', async () => {
    const items = [{ id: 1 }, { id: 2 }]
    const w = mountIt(items)
    const table = w.findComponent({ name: 'TabularPropertyTable' })
    expect(table.props()).toMatchObject({ deviceId: 9, items })
    expect(table.props('edit')).toBe(fns.edit)
    expect(table.props('remove')).toBe(fns.remove)
    table.vm.$emit('refresh')
    expect(refreshSpy).toHaveBeenCalledTimes(1)
    w.findComponent({ name: 'TablePropertyForm' }).vm.$emit('refresh')
    expect(refreshSpy).toHaveBeenCalledTimes(2)
  })

  it('bulk remove deletes the ids then refreshes the list', async () => {
    const w = mountIt()
    await w.findComponent({ name: 'TabularPropertyTable' }).props('bulkRemove')([
      { id: 4 },
      { id: 5 },
    ])
    expect(api.bulkDeleteSnmpPropertiesApi).toHaveBeenCalledWith([4, 5])
    expect(refreshSpy).toHaveBeenCalled()
  })

  it('crud callbacks hit the tabular property APIs', async () => {
    const w = mountIt()
    await w.vm.getSnmpProperties(10, 5)
    expect(api.getSnmpPropertyApi).toHaveBeenCalledWith(9, { type: 'tabular' }, 10, 5)
    await w.vm.addSnmpProperty({ name: 'p' })
    expect(api.createSnmpPropertyApi).toHaveBeenCalledWith(9, { name: 'p', fieldType: 'tabular' })
    await w.vm.updateSnmpProperty({ id: 1 })
    expect(api.updateSnmpPropertyApi).toHaveBeenCalledWith({ id: 1 })
    await w.vm.deleteSnmpProperty({ id: 2 })
    expect(api.deleteSnmpPropertyApi).toHaveBeenCalledWith(2)
  })
})
