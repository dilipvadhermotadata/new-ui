import { describe, it, expect, vi, beforeEach } from 'vitest'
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
vi.mock(
  '@/modules/asset-management/components/snmp-custom-property/snmp-device-properties/../../../api/snmp-properties-api',
  () => ({
    getSnmpPropertyApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
    deleteSnmpPropertyApi: vi.fn(() => Promise.resolve()),
    updateSnmpPropertyApi: vi.fn(() => Promise.resolve({})),
    createSnmpPropertyApi: vi.fn(() => Promise.resolve({})),
  })
)

import ScalarPropertyList from '@/modules/asset-management/components/snmp-custom-property/snmp-device-properties/scalar-property-list.vue'

describe('ScalarPropertyList', () => {
  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(ScalarPropertyList, {
      props: { deviceId: 1 },
      global: { plugins: [createPinia()] },
    })
  })

  it('mounts without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('renders FlotoCrudContainer', () => {
    expect(wrapper.findComponent({ name: 'FlotoCrudContainer' }).exists()).toBe(true)
  })

  it('tableColumns has 3 columns', () => {
    expect(wrapper.vm.tableColumns.length).toBe(3)
  })

  it('tableColumns contains oidLablel, oid, actions keys', () => {
    const keys = wrapper.vm.tableColumns.map((c) => c.key)
    expect(keys).toContain('oidLablel')
    expect(keys).toContain('oid')
    expect(keys).toContain('actions')
  })
})

describe('ScalarPropertyList - slots and api wiring', () => {
  const slotProps = {
    item: { id: 4, name: 'prop-a', canDelete: false },
    edit: vi.fn(),
    remove: vi.fn(),
    create: vi.fn(),
    submit: vi.fn(),
    cancel: vi.fn(),
    processing: false,
  }
  const CrudStub = {
    name: 'FlotoCrudContainer',
    props: ['fetchFn', 'createFn', 'deleteFn', 'updateFn', 'columns'],
    setup(_, { slots }) {
      return () => Object.values(slots).map((s) => s({ ...slotProps }))
    },
  }
  const TooltipStub = {
    setup:
      (_, { slots }) =>
      () => [slots.trigger?.(), slots.default?.()],
  }
  const build = (item) => {
    slotProps.item = item ?? slotProps.item
    return mount(ScalarPropertyList, {
      props: { deviceId: 9 },
      global: {
        plugins: [createPinia()],
        stubs: { FlotoCrudContainer: CrudStub, MTooltip: TooltipStub },
      },
    })
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders add, edit-title and item cells', () => {
    const text = build({ id: 4, name: 'prop-a', canDelete: false }).text()
    expect(text).toContain('add_scalar_property')
    expect(text).toContain('value_scalar_property')
    expect(text).toContain('prop-a')
    expect(text).toContain('update')
  })

  it('shows the add label for a new item', () => {
    const wrapper = build({ name: 'new' })
    expect(wrapper.find('#update-add-btn').text()).toBe('add')
  })

  it('button clicks call the crud slot callbacks', async () => {
    const wrapper = build({ id: 4, name: 'prop-a', canDelete: true })
    await wrapper.find('#update-add-btn').trigger('click')
    await wrapper.find('#cancel-btn').trigger('click')
    const buttons = wrapper.findAllComponents({ name: 'MButton' })
    for (const b of buttons) await b.trigger('click')
    expect(slotProps.submit).toHaveBeenCalled()
    expect(slotProps.cancel).toHaveBeenCalled()
    expect(slotProps.create).toHaveBeenCalled()
    expect(slotProps.edit).toHaveBeenCalled()
  })

  it('anchor link edits, delete confirm removes and canDelete controls visibility', async () => {
    const wrapper = build({ id: 4, name: 'prop-a', canDelete: false })
    wrapper.findComponent({ name: 'FlotoAnchorLink' }).vm.$emit('click')
    expect(slotProps.edit).toHaveBeenCalled()
    const del = wrapper.findComponent({ name: 'FlotoDeleteBtn' })
    expect(del.classes()).toContain('invisible')
    del.vm.$emit('confirm')
    expect(slotProps.remove).toHaveBeenCalled()
  })

  it('fetch/create/update/delete call the snmp api with the device id', async () => {
    const api =
      await import('@/modules/asset-management/components/snmp-custom-property/snmp-device-properties/../../../api/snmp-properties-api')
    const crud = build().findComponent(CrudStub)
    await crud.props('fetchFn')(10, 5)
    expect(api.getSnmpPropertyApi).toHaveBeenCalledWith(9, { type: 'scalar' }, 10, 5)
    await crud.props('createFn')({ name: 'n' })
    expect(api.createSnmpPropertyApi).toHaveBeenCalledWith(9, { name: 'n', fieldType: 'scalar' })
    await crud.props('updateFn')({ id: 1 })
    expect(api.updateSnmpPropertyApi).toHaveBeenCalledWith({ id: 1 })
    await crud.props('deleteFn')({ id: 2 })
    expect(api.deleteSnmpPropertyApi).toHaveBeenCalledWith(2)
  })
})
