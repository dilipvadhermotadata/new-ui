import { describe, it, expect, vi } from 'vitest'
import { shallowMount, mount, flushPromises } from '@vue/test-utils'
import { h } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

const getUsbConfigurationApi = vi.fn(() => Promise.resolve([{ id: 1 }]))
const createUsbConfigurationApi = vi.fn(() => Promise.resolve({ id: 2, name: 'new' }))
const getUsbConfigurationSupportedDataApi = vi.fn(() =>
  Promise.resolve({ unix: ['t1', 't2'], windows: ['t3'] })
)

vi.mock('../../../../api/usb-configuration-api.js', () => ({
  getUsbConfigurationApi: (...a) => getUsbConfigurationApi(...a),
  createUsbConfigurationApi: (...a) => createUsbConfigurationApi(...a),
  getUsbConfigurationSupportedDataApi: (...a) => getUsbConfigurationSupportedDataApi(...a),
}))

vi.mock('../usb-configuration-selection-list.vue', () => ({
  default: { name: 'UsbConfigurationSelectionList', template: '<div />' },
}))
vi.mock('@/components/data-picker/usb-configuration-type-picker.vue', () => ({
  default: { name: 'UsbConfigurationTypePicker', template: '<div />' },
}))
vi.mock('../usb-configuration-form.vue', () => ({
  default: { name: 'UsbConfigurationForm', template: '<div />' },
}))

import UsbConfigSelectedItemList from '../usb-config-selected-item-list.vue'

const stubs = {
  FlotoCrudContainer: { template: '<div><slot /></div>' },
  FlotoDrawer: { template: '<div><slot /></div>' },
  FlotoDeleteBtn: true,
  MButton: true,
  MRow: true,
}

describe('UsbConfigSelectedItemList', () => {
  it('mounts and calls supported data api', async () => {
    const wrapper = shallowMount(UsbConfigSelectedItemList, {
      props: { modelValue: [], hasActions: true },
      global: { stubs },
    })
    await flushPromises()
    expect(getUsbConfigurationSupportedDataApi).toHaveBeenCalled()
    expect(wrapper.exists()).toBe(true)
  })

  it('tableColumns includes actions when hasActions=true', () => {
    const wrapper = shallowMount(UsbConfigSelectedItemList, {
      props: { hasActions: true },
      global: { stubs },
    })
    const keys = wrapper.vm.$.setupState.tableColumns.map((c) => c.key)
    expect(keys).toContain('actions')
    expect(keys).toContain('name')
  })

  it('tableColumns excludes actions when hasActions=false', () => {
    const wrapper = shallowMount(UsbConfigSelectedItemList, {
      props: { hasActions: false },
      global: { stubs },
    })
    const keys = wrapper.vm.$.setupState.tableColumns.map((c) => c.key)
    expect(keys).not.toContain('actions')
  })

  it('getUsbConfigItems uses selectedIds when provided', async () => {
    const wrapper = shallowMount(UsbConfigSelectedItemList, {
      props: { selectedIds: [10, 20] },
      global: { stubs },
    })
    await wrapper.vm.$.setupState.getUsbConfigItems(10, 0)
    expect(getUsbConfigurationApi).toHaveBeenCalledWith({ ids: [10, 20] }, { quals: [] }, 10, 0)
  })

  it('getUsbConfigItems uses modelValue ids when no selectedIds', async () => {
    getUsbConfigurationApi.mockClear()
    const wrapper = shallowMount(UsbConfigSelectedItemList, {
      props: { modelValue: [{ id: 5 }, { id: 6 }] },
      global: { stubs },
    })
    await wrapper.vm.$.setupState.getUsbConfigItems(5, 0)
    expect(getUsbConfigurationApi).toHaveBeenCalledWith({ ids: [5, 6] }, { quals: [] }, 5, 0)
  })

  it('getUsbConfigItems uses props.fetchFn when provided', async () => {
    const customFetch = vi.fn(() => Promise.resolve([]))
    const wrapper = shallowMount(UsbConfigSelectedItemList, {
      props: { fetchFn: customFetch, modelValue: [{ id: 1 }] },
      global: { stubs },
    })
    await wrapper.vm.$.setupState.getUsbConfigItems(10, 0)
    expect(customFetch).toHaveBeenCalledWith({ ids: [1] }, 10, 0)
  })

  it('addUsbConfigItem emits update:modelValue', async () => {
    const wrapper = shallowMount(UsbConfigSelectedItemList, {
      props: { modelValue: [{ id: 1 }] },
      global: { stubs },
    })
    // stub refresh
    wrapper.vm.$.setupState.list = { refresh: vi.fn() }
    await wrapper.vm.$.setupState.addUsbConfigItem({ name: 'x' })
    await flushPromises()
    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toHaveLength(2)
  })

  it('deleteUsbConfigItem filters modelValue and emits', async () => {
    const wrapper = shallowMount(UsbConfigSelectedItemList, {
      props: { modelValue: [{ id: 1 }, { id: 2 }] },
      global: { stubs },
    })
    wrapper.vm.$.setupState.list = { refresh: vi.fn() }
    await wrapper.vm.$.setupState.deleteUsbConfigItem({ id: 1 })
    await flushPromises()
    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted[0][0]).toEqual([{ id: 2 }])
  })

  it('handleAddSelectedItems merges and closes drawer', async () => {
    const wrapper = shallowMount(UsbConfigSelectedItemList, {
      props: { modelValue: [{ id: 1 }] },
      global: { stubs },
    })
    wrapper.vm.$.setupState.list = { refresh: vi.fn() }
    wrapper.vm.$.setupState.selectedItems = [{ id: 9 }]
    wrapper.vm.$.setupState.isAddDrawerOpen = true
    wrapper.vm.$.setupState.handleAddSelectedItems()
    await flushPromises()
    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted[0][0]).toEqual([{ id: 1 }, { id: 9 }])
    expect(wrapper.vm.$.setupState.isAddDrawerOpen).toBe(false)
  })

  it('handleAddSelectedItems clears selection so a later add does not resubmit it', async () => {
    const wrapper = shallowMount(UsbConfigSelectedItemList, {
      props: { modelValue: [{ id: 1 }] },
      global: { stubs },
    })
    wrapper.vm.$.setupState.list = { refresh: vi.fn() }
    wrapper.vm.$.setupState.selectionChange([{ id: 9 }])
    wrapper.vm.$.setupState.handleAddSelectedItems()
    expect(wrapper.vm.$.setupState.selectedItems).toEqual([])

    await wrapper.setProps({ modelValue: [{ id: 1 }, { id: 9 }] })
    wrapper.vm.$.setupState.list = { refresh: vi.fn() }
    wrapper.vm.$.setupState.selectionChange([{ id: 5 }])
    wrapper.vm.$.setupState.handleAddSelectedItems()
    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted[1][0]).toEqual([{ id: 1 }, { id: 9 }, { id: 5 }])
  })

  it('cancelling the add drawer discards the pending selection', async () => {
    const DrawerStub = {
      name: 'FlotoDrawer',
      emits: ['hide'],
      template: '<div><slot /></div>',
    }
    const wrapper = shallowMount(UsbConfigSelectedItemList, {
      props: { modelValue: [{ id: 1 }] },
      global: { stubs: { ...stubs, FlotoDrawer: DrawerStub } },
    })
    wrapper.vm.$.setupState.list = { refresh: vi.fn() }
    wrapper.vm.$.setupState.isAddDrawerOpen = true
    wrapper.vm.$.setupState.selectionChange([{ id: 7 }, { id: 8 }])

    wrapper.findComponent(DrawerStub).vm.$emit('hide')
    await flushPromises()
    expect(wrapper.vm.$.setupState.isAddDrawerOpen).toBe(false)
    expect(wrapper.vm.$.setupState.selectedItems).toEqual([])

    wrapper.vm.$.setupState.isAddDrawerOpen = true
    wrapper.vm.$.setupState.selectionChange([{ id: 3 }])
    wrapper.vm.$.setupState.handleAddSelectedItems()
    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted[0][0]).toEqual([{ id: 1 }, { id: 3 }])
  })

  it('selectionChange updates selectedItems', () => {
    const wrapper = shallowMount(UsbConfigSelectedItemList, { global: { stubs } })
    wrapper.vm.$.setupState.selectionChange([{ id: 1 }, { id: 2 }])
    expect(wrapper.vm.$.setupState.selectedItems).toEqual([{ id: 1 }, { id: 2 }])
  })

  it('getUsbConfigTypeOptions maps platform options', async () => {
    const wrapper = shallowMount(UsbConfigSelectedItemList, { global: { stubs } })
    await flushPromises()
    const opts = wrapper.vm.$.setupState.getUsbConfigTypeOptions('unix')
    expect(opts).toEqual([
      { text: 't1', key: 't1' },
      { text: 't2', key: 't2' },
    ])
  })

  it('getUsbConfigTypeOptions returns empty for missing platform', async () => {
    const wrapper = shallowMount(UsbConfigSelectedItemList, { global: { stubs } })
    await flushPromises()
    expect(wrapper.vm.$.setupState.getUsbConfigTypeOptions('unknown')).toEqual([])
  })

  it('refresh delegates to list.refresh()', () => {
    const wrapper = shallowMount(UsbConfigSelectedItemList, { global: { stubs } })
    const r = vi.fn()
    wrapper.vm.$.setupState.list = { refresh: r }
    wrapper.vm.$.setupState.refresh()
    expect(r).toHaveBeenCalled()
  })
})

describe('UsbConfigSelectedItemList slots', () => {
  const scope = {
    item: {
      id: 3,
      name: 'USB-1',
      platform: 'unix',
      usbConfigType: 't1',
      configApplicableOn: 'current_user',
      usbConfigAction: 'block',
      description: 'desc',
    },
    create: vi.fn(),
    resetForm: vi.fn(),
    submit: vi.fn(),
    cancel: vi.fn(),
    remove: vi.fn(),
    processing: false,
    hide: vi.fn(),
  }
  const renderAll = (extraScope = {}) => ({
    render() {
      return h(
        'div',
        Object.keys(this.$slots).map((n) =>
          h('section', { 'data-slot': n }, this.$slots[n]({ ...scope, ...extraScope }))
        )
      )
    },
  })
  const mountIt = (props = {}, extraScope) =>
    mount(UsbConfigSelectedItemList, {
      props: { modelValue: [{ id: 1 }], ...props },
      global: {
        stubs: {
          FlotoCrudContainer: renderAll(extraScope),
          FlotoDrawer: renderAll(extraScope),
          MRow: {
            render() {
              return h('div', this.$slots.default?.())
            },
          },
          MButton: {
            props: ['id'],
            emits: ['click'],
            render() {
              return h(
                'button',
                { id: this.id, onClick: () => this.$emit('click') },
                this.$slots.default?.()
              )
            },
          },
          FlotoDeleteBtn: {
            emits: ['confirm'],
            render() {
              return h('i', { class: 'del', onClick: () => this.$emit('confirm') })
            },
          },
        },
      },
    })

  it('renders cell slots with item values', async () => {
    const wrapper = mountIt()
    await flushPromises()
    const text = wrapper.text()
    expect(text).toContain('USB-1')
    expect(text).toContain('current_user')
    expect(text).toContain('unix')
    expect(text).toContain('block')
    expect(text).toContain('desc')
  })

  it('falls back to --- for empty cell values', () => {
    const wrapper = mountIt({}, { item: { id: 0 } })
    expect(wrapper.text()).toContain('---')
    expect(wrapper.text()).toContain('value_usb_configuration')
  })

  it('create and add buttons: create calls scope create, add opens drawer', async () => {
    const wrapper = mountIt()
    await wrapper.find('#create-usb-config-item-btn').trigger('click')
    expect(scope.create).toHaveBeenCalled()
    await wrapper.find('#add-usb-config-item-btn').trigger('click')
    expect(wrapper.vm.$.setupState.isAddDrawerOpen).toBe(true)
  })

  it('hides add controls when allowAddOrCreate is false', () => {
    const wrapper = mountIt({ allowAddOrCreate: false })
    expect(wrapper.find('#create-usb-config-item-btn').exists()).toBe(false)
  })

  it('form action buttons call submit and cancel', async () => {
    const wrapper = mountIt()
    await wrapper.find('#add-update-btn').trigger('click')
    expect(scope.submit).toHaveBeenCalled()
    await wrapper.find('#cancel-btn').trigger('click')
    expect(scope.cancel).toHaveBeenCalled()
  })

  it('delete button confirm calls remove', async () => {
    const wrapper = mountIt()
    await wrapper.find('.del').trigger('click')
    expect(scope.remove).toHaveBeenCalled()
  })

  it('drawer add button adds selected items and closes drawer', async () => {
    const wrapper = mountIt()
    wrapper.vm.$.setupState.list = { refresh: vi.fn() }
    wrapper
      .findComponent({ name: 'UsbConfigurationSelectionList' })
      .vm.$emit('selection-change', [{ id: 8 }])
    await wrapper.vm.$nextTick()
    await wrapper.find('#add-btn').trigger('click')
    expect(wrapper.emitted('update:modelValue')[0][0]).toEqual([{ id: 1 }, { id: 8 }])
  })
})
