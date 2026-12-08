import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount, flushPromises } from '@vue/test-utils'
import { h } from 'vue'
import { bulkCreateSnmpPropertyApi } from '@/modules/asset-management/api/snmp-properties-api'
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
    bulkCreateSnmpPropertyApi: vi.fn(() => Promise.resolve()),
    getSnmpPropertyApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
  })
)

vi.mock('@/components/multiple-form-item.vue', () => ({
  default: {
    name: 'MultipleFormItem',
    props: ['modelValue'],
    emits: ['update:modelValue'],
    render() {
      return h(
        'div',
        this.$slots.default?.({
          item: { oid: 'x' },
          remove: () => {},
          add: () => {},
          update: () => {},
        })
      )
    },
  },
}))
vi.mock(
  '@/modules/asset-management/components/snmp-custom-property/snmp-device-properties/property-row.vue',
  () => ({
    default: { name: 'PropertyRow', template: '<i class="row" />' },
  })
)
vi.mock(
  '@/modules/asset-management/components/snmp-custom-property/snmp-device-properties/table-name-picker.vue',
  () => ({
    default: {
      name: 'TableNamePicker',
      props: ['modelValue'],
      emits: ['update:modelValue'],
      template: '<i />',
    },
  })
)

import TablePropertyForm from '@/modules/asset-management/components/snmp-custom-property/snmp-device-properties/table-property-form.vue'

describe('TablePropertyForm', () => {
  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(TablePropertyForm, {
      props: { deviceId: 1 },
      global: { plugins: [createPinia()] },
    })
  })

  it('mounts without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('isDrawerOpen starts false', () => {
    expect(wrapper.vm.isDrawerOpen).toBe(false)
  })

  it('formData.properties starts empty', () => {
    expect(wrapper.vm.formData.properties).toEqual([])
  })

  it('cancelAction sets isDrawerOpen false', () => {
    wrapper.vm.isDrawerOpen = true
    wrapper.vm.cancelAction()
    expect(wrapper.vm.isDrawerOpen).toBe(false)
  })

  it('handleTrigger emits trigger', () => {
    wrapper.vm.handleTrigger()
    expect(wrapper.emitted('trigger')).toBeDefined()
  })
})

describe('TablePropertyForm template', () => {
  const mountIt = () =>
    mount(TablePropertyForm, {
      props: { deviceId: 5 },
      slots: {},
      global: {
        plugins: [createPinia()],
        stubs: {
          FlotoDrawerForm: {
            name: 'FlotoDrawerForm',
            props: ['open'],
            emits: ['cancel', 'submit'],
            render() {
              return h('div', [
                this.$slots.header?.(),
                this.$slots.default?.(),
                this.$slots.actions?.({
                  submit: () => this.$emit('submit'),
                  hide: () => this.$emit('cancel'),
                }),
              ])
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
        },
      },
    })

  beforeEach(() => {
    vi.clearAllMocks()
    bulkCreateSnmpPropertyApi.mockResolvedValue()
  })

  it('renders the property row through MultipleFormItem slot', () => {
    const w = mountIt()
    expect(w.find('.row').exists()).toBe(true)
    expect(w.text()).toContain('display_name')
  })

  it('trigger click emits and opens drawer after 400ms', async () => {
    vi.useFakeTimers()
    const w = mountIt()
    await w.find('a').trigger('click')
    expect(w.emitted('trigger')).toHaveLength(1)
    expect(w.vm.isDrawerOpen).toBe(false)
    vi.advanceTimersByTime(400)
    vi.useRealTimers()
    expect(w.vm.isDrawerOpen).toBe(true)
    await w.vm.$nextTick()
    expect(w.findComponent({ name: 'FlotoDrawerForm' }).props('open')).toBe(true)
  })

  it('table name and properties v-models update formData', async () => {
    const w = mountIt()
    w.findComponent({ name: 'TableNamePicker' }).vm.$emit('update:modelValue', 'tbl')
    w.findComponent({ name: 'MultipleFormItem' }).vm.$emit('update:modelValue', [{ oid: '1' }])
    await w.vm.$nextTick()
    expect(w.vm.formData.tableName).toBe('tbl')
    expect(w.vm.formData.properties).toEqual([{ oid: '1' }])
  })

  it('add button submits tabular properties then closes, emits refresh and resets', async () => {
    const w = mountIt()
    w.vm.formData.tableName = 'tbl'
    w.vm.formData.properties = [{ oid: '1' }, { oid: '2' }]
    w.vm.isDrawerOpen = true
    await w.find('#add-btn').trigger('click')
    await flushPromises()
    expect(bulkCreateSnmpPropertyApi).toHaveBeenCalledWith(5, [
      { oid: '1', tableName: 'tbl', fieldType: 'tabular' },
      { oid: '2', tableName: 'tbl', fieldType: 'tabular' },
    ])
    expect(w.vm.isDrawerOpen).toBe(false)
    expect(w.emitted('refresh')).toHaveLength(1)
    expect(w.vm.formData.properties).toEqual([])
    expect(w.vm.formData.tableName).toBeUndefined()
  })

  it('cancel button closes the drawer', async () => {
    const w = mountIt()
    w.vm.isDrawerOpen = true
    await w.find('#cancel-btn').trigger('click')
    expect(w.vm.isDrawerOpen).toBe(false)
  })
})
