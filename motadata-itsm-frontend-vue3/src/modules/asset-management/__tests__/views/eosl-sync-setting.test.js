import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount } from '@vue/test-utils'
import * as router from 'vue-router'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))
vi.mock('vue-router', async () => {
  const { reactive } = await import('vue')
  const state = reactive({ params: {}, query: {}, meta: {}, name: 'test-route' })
  return {
    useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
    useRoute: () => state,
    __state: state,
  }
})
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: vi.fn(() => ({ getModuleRoute: vi.fn(() => ({ name: 'test-route' })) })),
}))
vi.mock('@/modules/asset-management/components/eosl-sync/update-eosl-db.vue', () => ({
  default: { template: '<div class="c-update" />', name: 'UpdateEoslDb' },
}))
vi.mock('@/modules/asset-management/components/eosl-sync/eosl-audit.vue', () => ({
  default: { template: '<div class="c-audit" />', name: 'EoslAudit' },
}))

import EoslSyncSetting from '../../views/eosl-sync-setting.vue'

describe('EoslSyncSetting view', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(EoslSyncSetting, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('initializes currentTab as update_eosl_db', () => {
    const wrapper = shallowMount(EoslSyncSetting, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.currentTab).toBe('update_eosl_db')
  })

  it('currentTab can be changed to eosl_audit', () => {
    const wrapper = shallowMount(EoslSyncSetting, {
      global: { plugins: [createPinia()] },
    })
    wrapper.vm.currentTab = 'eosl_audit'
    expect(wrapper.vm.currentTab).toBe('eosl_audit')
  })
})

describe('EoslSyncSetting tabs and header', () => {
  const mountIt = (setHeader) =>
    mount(EoslSyncSetting, {
      global: {
        plugins: [createPinia()],
        provide: setHeader ? { setAdminPageHeader: setHeader } : {},
        stubs: {
          AdminPage: { template: '<div><slot /></div>' },
          MTab: { props: ['activeKey'], template: '<div><slot /></div>' },
        },
      },
    })

  beforeEach(() => {
    router.__state.query = {}
  })

  it('shows the update tab by default and reports its header', () => {
    const setHeader = vi.fn()
    const w = mountIt(setHeader)
    expect(w.find('.c-update').exists()).toBe(true)
    expect(w.find('.c-audit').exists()).toBe(false)
    expect(setHeader).toHaveBeenCalledWith({ title: 'update_eosl_database' })
  })

  it('opens the audit tab from the query and reports its header', () => {
    router.__state.query = { tab: 'eosl_audit' }
    const setHeader = vi.fn()
    const w = mountIt(setHeader)
    expect(w.find('.c-audit').exists()).toBe(true)
    expect(w.find('.c-update').exists()).toBe(false)
    expect(setHeader).toHaveBeenCalledWith({ title: 'eosl_audit' })
  })

  it('updates the header when the tab changes and tolerates empty query changes', async () => {
    const setHeader = vi.fn()
    const w = mountIt(setHeader)
    router.__state.query = { tab: 'eosl_audit' }
    await w.vm.$nextTick()
    expect(w.vm.$.setupState.currentTab).toBe('eosl_audit')
    expect(setHeader).toHaveBeenLastCalledWith({ title: 'eosl_audit' })
    router.__state.query = {}
    await w.vm.$nextTick()
    expect(w.vm.$.setupState.currentTab).toBe('eosl_audit')
  })

  it('works without an admin page header provider', () => {
    const w = mountIt()
    expect(w.find('.c-update').exists()).toBe(true)
  })
})
