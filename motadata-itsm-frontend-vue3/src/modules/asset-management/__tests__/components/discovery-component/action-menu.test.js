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
vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: vi.fn(() => ({ availableModules: { value: [] } })),
}))
vi.mock('@/constants', () => ({
  default: { ASSET: 'asset', CMDB: 'cmdb', ASSET_HARDWARE: 'asset_hardware' },
}))
vi.mock(
  '@/modules/asset-management/components/discovery-component/action-menu-items/delete.vue',
  () => ({
    default: { name: 'DeleteAction', template: '<span/>' },
  })
)
vi.mock(
  '@/modules/asset-management/components/discovery-component/action-menu-items/update.vue',
  () => ({
    default: { name: 'UpdateAction', template: '<span/>' },
  })
)

import ActionMenu from '@/modules/asset-management/components/discovery-component/action-menu.vue'

describe('ActionMenu', () => {
  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(ActionMenu, {
      props: {
        moduleName: 'test_module',
        resourceId: 1,
        deleteFn: vi.fn(() => Promise.resolve()),
        updateFn: vi.fn(() => Promise.resolve()),
        item: { id: 1, displayName: 'Test', name: 'test' },
      },
      global: { plugins: [createPinia()] },
    })
  })

  it('renders without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('hides asset-in-stage when no asset module in license', () => {
    expect(wrapper.vm.hasAssetModule).toBe(false)
  })

  it('hides cmdb-in-stage when no cmdb module in license', () => {
    expect(wrapper.vm.hasCmdbModule).toBe(false)
  })

  it('shows asset-in-stage when asset module available', async () => {
    const { useLicenseComputed } = await import('@/state/license/helpers')
    vi.mocked(useLicenseComputed).mockReturnValueOnce({ availableModules: { value: ['asset'] } })
    const w = shallowMount(ActionMenu, {
      props: {
        moduleName: 'x',
        resourceId: 1,
        item: { id: 1 },
        deleteFn: vi.fn(),
        updateFn: vi.fn(),
      },
      global: { plugins: [createPinia()] },
    })
    expect(w.vm.hasAssetModule).toBe(true)
  })

  it('calls deleteFn with resourceId on handleDeleteItems', () => {
    const deleteFn = vi.fn(() => Promise.resolve())
    const w = shallowMount(ActionMenu, {
      props: { moduleName: 'x', resourceId: 42, item: { id: 42 }, deleteFn, updateFn: vi.fn() },
      global: { plugins: [createPinia()] },
    })
    w.vm.handleDeleteItems()
    expect(deleteFn).toHaveBeenCalledWith(42)
  })

  it('calls updateFn with item on handleUpdateItems', () => {
    const updateFn = vi.fn(() => Promise.resolve())
    const item = { id: 1, name: 'Test' }
    const w = shallowMount(ActionMenu, {
      props: { moduleName: 'x', resourceId: 1, item, deleteFn: vi.fn(), updateFn },
      global: { plugins: [createPinia()] },
    })
    w.vm.handleUpdateItems()
    expect(updateFn).toHaveBeenCalledWith(item)
  })

  it('emits bulk-update-error with filtered items on handleFailedResponse', () => {
    const item = { id: 1, displayName: 'Asset', name: 'asset-1' }
    wrapper = shallowMount(ActionMenu, {
      props: {
        moduleName: 'x',
        resourceId: 1,
        item: { id: 1 },
        deleteFn: vi.fn(),
        updateFn: vi.fn(),
      },
      global: { plugins: [createPinia()] },
    })
    wrapper.vm.handleFailedResponse({
      failed: [{ id: 1, message: 'Error' }],
      items: [item],
    })
    expect(wrapper.emitted('bulk-update-error')).toBeTruthy()
  })

  describe('with rendered slots', () => {
    const updateMenuItems = vi.fn()
    const slotStubs = {
      FlotoActionMenuWrapper: {
        name: 'FlotoActionMenuWrapper',
        setup(_, { slots, expose }) {
          expose({ updateMenuItems })
          return () => h('div', slots.default?.())
        },
      },
      MDropdown: {
        name: 'MDropdown',
        emits: ['show', 'openChange'],
        props: ['open'],
        setup(_, { slots }) {
          return () => h('div', [slots.trigger?.(), slots.menu?.()])
        },
      },
      FlotoAnchorLink: {
        name: 'FlotoAnchorLink',
        emits: ['click'],
        setup(_, { slots, emit }) {
          return () => h('a', { onClick: () => emit('click') }, slots.default?.())
        },
      },
      AssetInStage: {
        name: 'AssetInStage',
        props: ['show', 'moduleName'],
        emits: ['update:show', 'bulk-update-error', 'refresh'],
        template: '<div />',
      },
    }
    const mountMenu = async (modules = ['asset', 'cmdb']) => {
      const { useLicenseComputed } = await import('@/state/license/helpers')
      vi.mocked(useLicenseComputed).mockReturnValue({ availableModules: { value: modules } })
      return mount(ActionMenu, {
        props: {
          moduleName: 'm',
          resourceId: 5,
          item: { id: 5 },
          deleteFn: vi.fn(() => Promise.resolve()),
          updateFn: vi.fn(() => Promise.resolve()),
        },
        global: { plugins: [createPinia()], stubs: slotStubs },
      })
    }

    it('renders asset and ci stage items only when licensed', async () => {
      const full = await mountMenu()
      expect(full.find('#asset-in-stage-item').exists()).toBe(true)
      expect(full.find('#ci-in-stage-item').exists()).toBe(true)
      const none = await mountMenu([])
      expect(none.find('#asset-in-stage-item').exists()).toBe(false)
      expect(none.find('#ci-in-stage-item').exists()).toBe(false)
    })

    it('opens the asset stage drawer on click and hides the dropdown', async () => {
      const wrapper = await mountMenu()
      const dropdown = wrapper.findComponent({ name: 'MDropdown' })
      dropdown.vm.$emit('openChange', true)
      await wrapper.vm.$nextTick()
      expect(dropdown.props('open')).toBe(true)
      await wrapper.find('#asset-in-stage-item a').trigger('click')
      const [assetDrawer] = wrapper.findAllComponents({ name: 'AssetInStage' })
      expect(assetDrawer.props('show')).toBe(true)
      expect(dropdown.props('open')).toBe(false)
      assetDrawer.vm.$emit('update:show', false)
      await wrapper.vm.$nextTick()
      expect(assetDrawer.props('show')).toBe(false)
    })

    it('opens the ci stage drawer and forwards refresh', async () => {
      const wrapper = await mountMenu()
      await wrapper.find('#ci-in-stage-item a').trigger('click')
      const ciDrawer = wrapper.findAllComponents({ name: 'AssetInStage' })[1]
      expect(ciDrawer.props('show')).toBe(true)
      ciDrawer.vm.$emit('refresh')
      expect(wrapper.emitted('refresh')).toHaveLength(1)
      ciDrawer.vm.$emit('update:show', false)
      await wrapper.vm.$nextTick()
      expect(ciDrawer.props('show')).toBe(false)
    })

    it('maps failed bulk updates to display data and drops unmatched ids', async () => {
      const wrapper = await mountMenu()
      const [assetDrawer] = wrapper.findAllComponents({ name: 'AssetInStage' })
      assetDrawer.vm.$emit('bulk-update-error', {
        failed: [
          { id: 1, message: 'bad' },
          { id: 99, message: 'gone' },
        ],
        items: [{ id: 1, displayName: 'Asset', name: 'a-1' }],
      })
      expect(wrapper.emitted('bulk-update-error')[0][0]).toEqual([
        { id: 1, message: 'bad', subject: 'Asset', name: 'a-1' },
      ])
    })

    it('refreshes menu items when the dropdown is shown', async () => {
      const wrapper = await mountMenu()
      wrapper.findComponent({ name: 'MDropdown' }).vm.$emit('show')
      expect(updateMenuItems).toHaveBeenCalled()
    })
  })
})
