import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount } from '@vue/test-utils'
import { h } from 'vue'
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
vi.mock('@/composables/useModules', () => ({
  useModules: vi.fn(() => ({ getModuleRoute: vi.fn(() => ({ name: 'route' })) })),
}))
vi.mock('@/constants', () => ({ default: { ASSET_HARDWARE: 'asset_hardware' } }))
vi.mock('@/state/asset-type/helpers', () => ({
  useAssetTypeComputed: vi.fn(() => ({ assetTypes: { value: [] } })),
}))
vi.mock('@/utils/table', () => ({ calculateTableHeight: vi.fn(() => 300) }))
// findValueObject may return undefined — default param in getChildIds handles this
vi.mock('@/data/recursive', () => ({ findValueObject: vi.fn(() => undefined) }))

vi.mock('@/modules/auto-ticket-create/components/schedule-form.vue', () => ({
  default: {
    name: 'ScheduleForm',
    props: ['modelValue'],
    emits: ['update:modelValue'],
    template: '<div />',
  },
}))
vi.mock(
  '@/modules/asset-management/components/wake-on-lan/wol-asset-selection-component.vue',
  () => ({
    default: {
      name: 'WolAssetSelectionComponent',
      props: ['modelValue', 'assetTypeIds', 'moduleName'],
      emits: ['update:modelValue'],
      template: '<div />',
    },
  })
)

import { findValueObject } from '@/data/recursive'
import { useAssetTypeComputed } from '@/state/asset-type/helpers'
import WakeOnLanSchedulerForm from '@/modules/asset-management/components/wake-on-lan/wake-on-lan-scheduler-form.vue'

describe('WakeOnLanSchedulerForm', () => {
  const defaultValue = { name: '', description: '', targetComputerList: [], flotoSchedule: {} }

  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(WakeOnLanSchedulerForm, {
      props: { defaultValue },
      global: { plugins: [createPinia()] },
    })
  })

  it('mounts without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('formData is initialized from defaultValue', () => {
    expect(wrapper.vm.formData.name).toBe('')
  })

  it('computerTableHeight is computed', () => {
    expect(typeof wrapper.vm.computerTableHeight).toBe('number')
  })

  it('globalProcessing returns false when not processing', () => {
    expect(wrapper.vm.globalProcessing).toBe(false)
  })

  it('handleSubmit emits submit event', async () => {
    await wrapper.vm.handleSubmit()
    expect(wrapper.emitted('submit')).toBeDefined()
  })

  describe('rendered form', () => {
    const stubs = {
      FlotoPageHeader: {
        name: 'FlotoPageHeader',
        props: ['title'],
        setup(_, { slots }) {
          return () => h('div', [slots['after-title']?.()])
        },
      },
      FlotoFormItem: {
        name: 'FlotoFormItem',
        emits: ['update:modelValue'],
        setup(_, { slots }) {
          return () => h('div', slots.default?.())
        },
      },
      FlotoForm: {
        name: 'FlotoForm',
        emits: ['submit'],
        setup(_, { slots }) {
          return () => h('form', [slots.default?.()])
        },
      },
      MButton: {
        name: 'MButton',
        props: ['loading'],
        setup(_, { slots }) {
          return () => h('button', slots.default?.())
        },
      },
    }
    const mountIt = (props = {}) =>
      mount(WakeOnLanSchedulerForm, {
        props: { defaultValue: { ...defaultValue, ...(props.defaultValue || {}) }, ...props },
        global: { stubs },
      })

    it('titles the page create or edit and labels the submit button accordingly', () => {
      expect(mountIt().findComponent({ name: 'FlotoPageHeader' }).props('title')).toBe(
        'create wol_schedule'
      )
      expect(mountIt().find('#add-update-btn').text()).toBe('add')
      const edit = mountIt({ defaultValue: { id: 4 } })
      expect(edit.findComponent({ name: 'FlotoPageHeader' }).props('title')).toBe(
        'edit wol_schedule'
      )
      expect(edit.find('#add-update-btn').text()).toBe('update')
    })

    it('writes name, description, schedule and computers into the form data', () => {
      const w = mountIt()
      const items = w.findAllComponents({ name: 'FlotoFormItem' })
      items[0].vm.$emit('update:modelValue', 'WOL 1')
      items[1].vm.$emit('update:modelValue', 'desc')
      w.findComponent({ name: 'ScheduleForm' }).vm.$emit('update:modelValue', {
        frequency: 'daily',
      })
      w.findComponent({ name: 'WolAssetSelectionComponent' }).vm.$emit('update:modelValue', [1, 2])
      items[2].vm.$emit('update:modelValue', [1, 2])
      expect(w.vm.formData).toMatchObject({
        name: 'WOL 1',
        description: 'desc',
        flotoSchedule: { frequency: 'daily' },
        targetComputerList: [1, 2],
      })
    })

    it('emits the form data on submit and clears the internal processing flag next tick', async () => {
      const w = mountIt()
      w.vm.formData.name = 'N'
      w.findComponent({ name: 'FlotoForm' }).vm.$emit('submit')
      expect(w.emitted('submit')[0][0]).toMatchObject({ name: 'N' })
      expect(w.vm.globalProcessing).toBe(true)
      await w.vm.$nextTick()
      expect(w.vm.globalProcessing).toBe(false)
    })

    it('treats the processing prop as global processing', () => {
      expect(mountIt({ processing: true }).vm.globalProcessing).toBe(true)
    })

    it('sizes the computer table from the selected list', () => {
      expect(
        mountIt({ defaultValue: { targetComputerList: [1, 2, 3] } }).vm.computerTableHeight
      ).toBe(300)
    })

    it('collects windows desktop and laptop asset type ids including children', () => {
      useAssetTypeComputed.mockReturnValueOnce({ assetTypes: { value: ['tree'] } })
      findValueObject
        .mockReturnValueOnce({ id: 1, children: [{ id: 2, children: [{ id: 3 }] }] })
        .mockReturnValueOnce({ id: 4 })
      const w = mountIt()
      expect(findValueObject).toHaveBeenCalledWith(
        ['tree'],
        'Windows Desktop',
        'children',
        'systemName'
      )
      expect(findValueObject).toHaveBeenCalledWith(
        ['tree'],
        'Windows Laptop',
        'children',
        'systemName'
      )
      expect(w.findComponent({ name: 'WolAssetSelectionComponent' }).props('assetTypeIds')).toEqual(
        [1, 2, 3, 4]
      )
    })
  })
})
