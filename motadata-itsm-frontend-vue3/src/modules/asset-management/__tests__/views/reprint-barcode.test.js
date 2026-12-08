import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k, __t: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: 'test-route' }),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: vi.fn(() => ({ getModuleRoute: vi.fn(() => ({ name: 'test-route' })) })),
}))
vi.mock('@/utils/barcode', () => ({ gotToPrint: vi.fn() }))
vi.mock('../../api/barcode-api', () => ({
  downloadReprintApi: vi.fn(() => Promise.resolve({ barcodeData: [] })),
}))

import ReprintBarcode from '../../views/reprint-barcode.vue'

describe('ReprintBarcode view', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  const defaultData = {
    autoGenerationStrategy: 'asset_type_wise',
    prefix: 'ASS',
    startedFrom: 1,
    currentValue: 100,
  }

  it('renders without errors', () => {
    const wrapper = shallowMount(ReprintBarcode, {
      props: { defaultData },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('isDrawerOpen starts as false', () => {
    const wrapper = shallowMount(ReprintBarcode, {
      props: { defaultData },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.isDrawerOpen).toBe(false)
  })

  it('cancelAction sets isDrawerOpen to false', () => {
    const wrapper = shallowMount(ReprintBarcode, {
      props: { defaultData },
      global: { plugins: [createPinia()] },
    })
    wrapper.vm.isDrawerOpen = true
    wrapper.vm.cancelAction()
    expect(wrapper.vm.isDrawerOpen).toBe(false)
  })

  it('validationRulesForPrintFrom computed has min_value', () => {
    const wrapper = shallowMount(ReprintBarcode, {
      props: { defaultData },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.validationRulesForPrintFrom).toHaveProperty('min_value')
  })
})

import { mount, flushPromises } from '@vue/test-utils'
import { gotToPrint } from '@/utils/barcode'
import { downloadReprintApi } from '../../api/barcode-api'

describe('ReprintBarcode interactions', () => {
  const defaultData = {
    autoGenerationStrategy: 'x',
    prefix: 'ASS',
    startedFrom: 1,
    currentValue: 100,
  }
  const Drawer = {
    name: 'FlotoDrawerForm',
    props: ['open'],
    template:
      '<div><slot name="header" /><slot /><slot name="actions" :submit="() => $emit(\'submit\')" :hide="() => $emit(\'cancel\')" :processing="false" /></div>',
  }
  const mountIt = (slots) =>
    mount(ReprintBarcode, {
      props: { defaultData },
      slots,
      global: {
        stubs: {
          FlotoDrawerForm: Drawer,
          MButton: {
            emits: ['click'],
            template: '<button @click="$emit(\'click\')"><slot /></button>',
          },
        },
      },
    })

  beforeEach(() => {
    vi.clearAllMocks()
    vi.useFakeTimers()
  })
  afterEach(() => vi.useRealTimers())

  it('click copies defaultData and opens the drawer after delay', async () => {
    const w = mountIt()
    await w.find('a').trigger('click')
    expect(w.findComponent(Drawer).props('open')).toBe(false)
    vi.advanceTimersByTime(400)
    await w.vm.$nextTick()
    expect(w.findComponent(Drawer).props('open')).toBe(true)
    expect(w.vm.validationRulesForPrintFrom).toEqual({ min_value: 1, max_value: 100 })
    expect(w.vm.validationRulesForPrintTo.max_value).toBe(100)
  })

  it('renders custom default slot instead of the button', () => {
    const w = mountIt({ default: '<span class="c" />' })
    expect(w.find('.c').exists()).toBe(true)
  })

  it('submit downloads, prints and closes', async () => {
    downloadReprintApi.mockResolvedValueOnce({ barcodeData: ['b1'] })
    const w = mountIt()
    w.vm.isDrawerOpen = true
    w.findComponent(Drawer).vm.$emit('submit')
    await vi.advanceTimersByTimeAsync(0)
    expect(downloadReprintApi).toHaveBeenCalled()
    expect(gotToPrint).toHaveBeenCalledWith({ barcodes: ['b1'] })
    expect(w.vm.isDrawerOpen).toBe(false)
  })

  it('cancel emitted by drawer closes it', () => {
    const w = mountIt()
    w.vm.isDrawerOpen = true
    w.findComponent(Drawer).vm.$emit('cancel')
    expect(w.vm.isDrawerOpen).toBe(false)
  })

  it('failed download keeps drawer open and does not print', async () => {
    downloadReprintApi.mockRejectedValueOnce(new Error('x'))
    const w = mountIt()
    w.vm.isDrawerOpen = true
    const p = w.vm.handleReprintBarcode()
    await expect(p).rejects.toThrow('x')
    expect(gotToPrint).not.toHaveBeenCalled()
    expect(w.vm.isDrawerOpen).toBe(true)
  })
})
