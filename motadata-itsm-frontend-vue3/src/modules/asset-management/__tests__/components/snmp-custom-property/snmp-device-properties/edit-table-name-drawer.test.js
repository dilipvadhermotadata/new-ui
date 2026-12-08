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
  '@/modules/asset-management/components/snmp-custom-property/snmp-device-properties/../../../api/snmp-properties-api',
  () => ({
    bulkUpdateSnmpPropertiesApi: vi.fn(() => Promise.resolve()),
    getSnmpPropertyApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
  })
)

vi.mock('@/modules/asset-management/api/snmp-properties-api', () => ({
  bulkUpdateSnmpPropertiesApi: vi.fn(() => Promise.resolve()),
}))
vi.mock('@/components/table/resizable-table.vue', () => ({
  default: { name: 'ResizableTable', template: '<div><slot /></div>' },
}))
vi.mock(
  '@/modules/asset-management/components/snmp-custom-property/snmp-device-properties/table-name-picker.vue',
  () => ({ default: { name: 'TableNamePicker', props: ['modelValue'], template: '<div />' } })
)

import { bulkUpdateSnmpPropertiesApi } from '@/modules/asset-management/api/snmp-properties-api'
import EditTableNameDrawer from '@/modules/asset-management/components/snmp-custom-property/snmp-device-properties/edit-table-name-drawer.vue'

describe('EditTableNameDrawer', () => {
  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(EditTableNameDrawer, {
      props: { tableName: 'myTable', deviceId: 1, properties: [] },
      global: { plugins: [createPinia()] },
    })
  })

  it('mounts without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('isDrawerOpen starts false', () => {
    expect(wrapper.vm.isDrawerOpen).toBe(false)
  })

  it('formData.tableName initialized to prop', () => {
    expect(wrapper.vm.formData.tableName).toBe('myTable')
  })

  it('cancelAction sets isDrawerOpen false', () => {
    wrapper.vm.isDrawerOpen = true
    wrapper.vm.cancelAction()
    expect(wrapper.vm.isDrawerOpen).toBe(false)
  })

  it('tableColumns has 2 columns', () => {
    expect(wrapper.vm.tableColumns.length).toBe(2)
  })

  describe('rendered drawer', () => {
    const hide = vi.fn()
    const submit = vi.fn()
    const stubs = {
      FlotoAnchorLink: {
        name: 'FlotoAnchorLink',
        emits: ['click'],
        setup(_, { slots, emit }) {
          return () => h('a', { onClick: () => emit('click') }, slots.default?.())
        },
      },
      FlotoDrawerForm: {
        name: 'FlotoDrawerForm',
        props: ['open'],
        emits: ['cancel', 'submit'],
        setup(_, { slots }) {
          return () =>
            h('div', [
              slots.header?.(),
              slots.default?.(),
              slots.actions?.({ hide, submit, processing: false }),
            ])
        },
      },
      MTooltip: {
        name: 'MTooltip',
        setup(_, { slots }) {
          return () => h('div', [slots.trigger?.(), slots.default?.()])
        },
      },
      MButton: {
        name: 'MButton',
        emits: ['click'],
        setup(_, { slots, emit }) {
          return () => h('button', { onClick: () => emit('click') }, slots.default?.())
        },
      },
    }
    const properties = [
      { id: 1, oidLablel: 'Name1', oid: '1.3.1' },
      { id: 2, oidLablel: 'Name2', oid: '1.3.2' },
    ]
    const mountIt = () =>
      mount(EditTableNameDrawer, {
        props: { tableName: 'myTable', deviceId: 9, properties },
        global: { stubs },
      })

    it('renders the property rows and column headers', () => {
      const w = mountIt()
      expect(w.find('thead').text()).toContain('display_name')
      expect(w.findAll('tbody tr')).toHaveLength(2)
      expect(w.find('tbody').text()).toContain('1.3.2')
    })

    it('opens the drawer 400ms after the link is clicked', async () => {
      vi.useFakeTimers()
      const w = mountIt()
      await w.find('a').trigger('click')
      expect(w.findComponent({ name: 'FlotoDrawerForm' }).props('open')).toBe(false)
      vi.advanceTimersByTime(400)
      await w.vm.$nextTick()
      vi.useRealTimers()
      expect(w.findComponent({ name: 'FlotoDrawerForm' }).props('open')).toBe(true)
    })

    it('closes the drawer on cancel', async () => {
      const w = mountIt()
      w.vm.isDrawerOpen = true
      w.findComponent({ name: 'FlotoDrawerForm' }).vm.$emit('cancel')
      await w.vm.$nextTick()
      expect(w.findComponent({ name: 'FlotoDrawerForm' }).props('open')).toBe(false)
    })

    it('bulk updates every property with the chosen table name, then closes and refreshes', async () => {
      const w = mountIt()
      w.findComponent({ name: 'TableNamePicker' }).vm.$emit('update:modelValue', 'newTable')
      w.vm.isDrawerOpen = true
      w.findComponent({ name: 'FlotoDrawerForm' }).vm.$emit('submit')
      await flushPromises()
      expect(bulkUpdateSnmpPropertiesApi).toHaveBeenCalledWith({
        1: { tableName: 'newTable' },
        2: { tableName: 'newTable' },
      })
      expect(w.emitted('refresh')).toHaveLength(1)
      expect(w.findComponent({ name: 'FlotoDrawerForm' }).props('open')).toBe(false)
    })

    it('action buttons delegate to the drawer slot props', async () => {
      const w = mountIt()
      const buttons = w.findAll('button')
      await buttons.find((b) => b.text() === 'update').trigger('click')
      await buttons.find((b) => b.text() === 'cancel').trigger('click')
      expect(submit).toHaveBeenCalled()
      expect(hide).toHaveBeenCalled()
    })
  })
})
