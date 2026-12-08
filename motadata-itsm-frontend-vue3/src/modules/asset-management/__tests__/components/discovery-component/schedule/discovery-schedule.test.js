import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const { assetCiTitle } = vi.hoisted(() => ({
  assetCiTitle: vi.fn(() => 'AssetCI'),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k, __t: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
}))
vi.mock('@/constants', () => ({ default: { ASSET: 'asset', CMDB: 'cmdb' } }))
vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: vi.fn(() => ({ availableModules: { value: ['asset', 'cmdb'] } })),
}))
vi.mock('@/modules/asset-management/helpers/asset-ci-label.js', () => ({ assetCiTitle }))
vi.mock('@/components/schedule/once-input.vue', () => ({ default: { name: 'OnceInput', template: '<div />' } }))
vi.mock('@/components/schedule/daily-input.vue', () => ({ default: { name: 'DailyInput', template: '<div />' } }))
vi.mock('@/components/schedule/weekly-input.vue', () => ({ default: { name: 'WeeklyInput', template: '<div />' } }))
vi.mock('@/components/schedule/monthly-input.vue', () => ({ default: { name: 'MonthlyInput', template: '<div />' } }))
vi.mock('@/components/schedule/interval-input.vue', () => ({ default: { name: 'IntervalInput', template: '<div />' } }))

import DiscoverySchedule from '../../../../components/discovery-component/schedule/discovery-schedule.vue'

const mountIt = (props = {}) =>
  shallowMount(DiscoverySchedule, {
    props: { defaultData: { discoverySchedule: {}, addAssetToCmdb: false }, ...props },
    global: { plugins: [createPinia()] },
  })

describe('DiscoverySchedule', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without errors', () => {
    expect(mountIt().exists()).toBe(true)
  })

  it('editing starts as false', () => {
    expect(mountIt().vm.editing).toBe(false)
  })

  it('emits current-editing=false on initial mount (immediate watcher)', () => {
    const wrapper = mountIt()
    expect(wrapper.emitted('current-editing')).toEqual([[false]])
  })

  it('alreadyCreated is truthy when defaultData.discoverySchedule.frequency is set', () => {
    const wrapper = mountIt({ defaultData: { discoverySchedule: { frequency: 'daily' } } })
    expect(wrapper.vm.alreadyCreated).toBeTruthy()
  })

  it('alreadyCreated is falsy when no frequency set', () => {
    expect(mountIt().vm.alreadyCreated).toBeFalsy()
  })

  it('hasAssetModule and hasCmdbModule reflect availableModules', () => {
    const vm = mountIt().vm
    expect(vm.hasAssetModule).toBe(true)
    expect(vm.hasCmdbModule).toBe(true)
  })

  it('assetCiTitleValue uses assetCiTitle helper', () => {
    expect(mountIt().vm.assetCiTitleValue).toBe('AssetCI')
    expect(assetCiTitle).toHaveBeenCalledWith(true, true)
  })

  it('scheduleFrequencyOptions exposes 5 frequencies', () => {
    const keys = mountIt().vm.scheduleFrequencyOptions.map((o) => o.key)
    expect(keys).toEqual(['once', 'daily', 'weekly', 'monthly', 'interval'])
  })

  it('scheduleValue getter returns formData.discoverySchedule', () => {
    const wrapper = mountIt({ defaultData: { discoverySchedule: { frequency: 'daily' } } })
    expect(wrapper.vm.scheduleValue.frequency).toBe('daily')
  })

  it('scheduleValue getter returns default { addAssetToCmdb: true } when discoverySchedule missing', () => {
    const wrapper = mountIt({ defaultData: { addAssetToCmdb: false } })
    expect(wrapper.vm.scheduleValue).toEqual({ addAssetToCmdb: true })
  })

  it('cancelEditing resets editing and clones defaultData', () => {
    const wrapper = mountIt({ defaultData: { discoverySchedule: { frequency: 'weekly' } } })
    wrapper.vm.editing = true
    wrapper.vm.formData.discoverySchedule = { frequency: 'monthly' }
    wrapper.vm.cancelEditing()
    expect(wrapper.vm.editing).toBe(false)
    expect(wrapper.vm.formData.discoverySchedule).toEqual({ frequency: 'weekly' })
  })

  it('handleChange merges into formData', () => {
    const wrapper = mountIt()
    wrapper.vm.handleChange({ frequency: 'daily', addAssetToCmdb: true })
    expect(wrapper.vm.formData).toMatchObject({ frequency: 'daily', addAssetToCmdb: true })
  })

  it('handleSave emits "submit" with formData', () => {
    const wrapper = mountIt()
    wrapper.vm.formData = { foo: 'bar' }
    wrapper.vm.handleSave()
    expect(wrapper.emitted('submit')).toEqual([[{ foo: 'bar' }]])
  })

  it('submit calls formRef.submit', () => {
    const wrapper = mountIt()
    const submitFn = vi.fn()
    wrapper.vm.formRef = { submit: submitFn }
    wrapper.vm.submit()
    expect(submitFn).toHaveBeenCalled()
  })

  it('emits current-editing when editing becomes true', async () => {
    const wrapper = mountIt()
    wrapper.vm.editing = true
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('current-editing')).toEqual([[false], [true]])
  })
})
