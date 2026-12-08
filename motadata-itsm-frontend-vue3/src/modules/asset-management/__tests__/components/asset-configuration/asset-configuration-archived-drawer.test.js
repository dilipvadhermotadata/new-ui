import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount, mount } from '@vue/test-utils'
import { h } from 'vue'
import { createPinia, setActivePinia } from 'pinia'

const { searchAssetConfigurationApi } = vi.hoisted(() => ({
  searchAssetConfigurationApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
}))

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
  useModules: vi.fn(() => ({
    getModuleRoute: vi.fn((mod, route, opts) => ({ name: `${mod}.${route}`, ...(opts || {}) })),
  })),
}))
vi.mock('@/filters/datetime', () => ({ default: vi.fn(() => '01/01/2024') }))
vi.mock('../../../api/asset-configuration-api.js', () => ({ searchAssetConfigurationApi }))
vi.mock('@/constants', () => ({ default: { ASSET_CONFIGURATION: 'asset_configuration' } }))

vi.mock('@/components/data-picker/deployment-policy-picker.vue', () => ({
  default: { name: 'DeploymentPolicyPicker', props: ['value'], template: '<div class="dpp" />' },
}))
vi.mock('@/components/resource/resource-list-title.vue', () => ({
  default: { name: 'ResourceListTitle', props: ['name', 'link'], template: '<div class="rlt" />' },
}))

import AssetConfigurationArchivedDrawer from '../../../components/asset-configuration/asset-configuration-archived-drawer.vue'

const mountIt = (props = {}) =>
  shallowMount(AssetConfigurationArchivedDrawer, {
    props,
    global: { plugins: [createPinia()] },
  })

describe('AssetConfigurationArchivedDrawer', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    vi.useFakeTimers()
  })

  afterEach(() => vi.useRealTimers())

  it('renders without error with explicit moduleName prop', () => {
    expect(mountIt({ moduleName: 'usb_configuration' }).exists()).toBe(true)
  })

  it('renders without moduleName prop and uses constants.ASSET_CONFIGURATION default', () => {
    expect(mountIt().exists()).toBe(true)
  })

  it('initializes isDrawerOpen as false', () => {
    expect(mountIt().vm.isDrawerOpen).toBe(false)
  })

  it('initializes searchTerm as empty string', () => {
    expect(mountIt().vm.searchTerm).toBe('')
  })

  it('triggerDrawer opens drawer after 200ms', () => {
    const wrapper = mountIt()
    wrapper.vm.triggerDrawer()
    expect(wrapper.vm.isDrawerOpen).toBe(false)
    vi.advanceTimersByTime(200)
    expect(wrapper.vm.isDrawerOpen).toBe(true)
  })

  it('handleHide closes drawer after 400ms', () => {
    const wrapper = mountIt()
    wrapper.vm.isDrawerOpen = true
    wrapper.vm.handleHide()
    expect(wrapper.vm.isDrawerOpen).toBe(true)
    vi.advanceTimersByTime(400)
    expect(wrapper.vm.isDrawerOpen).toBe(false)
  })

  it('tableColumns expose the expected keys in order', () => {
    const keys = mountIt().vm.tableColumns.map((c) => c.key)
    expect(keys).toEqual([
      'name',
      'displayName',
      'remoteDeployStage',
      'deploymentPolicyId',
      'installAfterTime',
      'expireTime',
    ])
  })

  it('fetchAssetConfiguration calls searchAssetConfigurationApi with archived=true filter', async () => {
    const wrapper = mountIt({ moduleName: 'usb_configuration' })
    wrapper.vm.searchTerm = 'foo'
    await wrapper.vm.fetchAssetConfiguration(10, 0, { sort: 'asc' })
    expect(searchAssetConfigurationApi).toHaveBeenCalledWith(
      'usb_configuration',
      { archived: true, displayName: 'foo' },
      10,
      0,
      { sort: 'asc' }
    )
  })

  it('fetchAssetConfiguration uses default moduleName when prop missing', async () => {
    const wrapper = mountIt()
    await wrapper.vm.fetchAssetConfiguration(5, 5)
    expect(searchAssetConfigurationApi).toHaveBeenCalledWith(
      'asset_configuration',
      expect.objectContaining({ archived: true }),
      5,
      5,
      undefined
    )
  })
})

describe('AssetConfigurationArchivedDrawer rendered slots', () => {
  const hide = vi.fn()
  const refreshList = vi.fn()
  const row = (over = {}) => ({
    id: 4,
    name: 'CFG-4',
    archived: false,
    remoteDeployStage: 'deployed',
    deploymentPolicyId: 2,
    installAfterTime: 100,
    expireTime: 0,
    ...over,
  })
  let currentItem
  const stubs = {
    FlotoDrawer: {
      name: 'FlotoDrawer',
      props: ['open'],
      emits: ['hide'],
      setup(_, { slots }) {
        return () => h('div', [slots.title?.(), slots.default?.(), slots.actions?.({ hide })])
      },
    },
    FlotoCrudContainer: {
      name: 'FlotoCrudContainer',
      props: ['fetchFn', 'columns', 'moduleName'],
      setup(_, { slots }) {
        return () =>
          h('div', [
            slots['add-controls']?.({ refreshList }),
            h('table', [
              h('tr', [
                slots.name?.({ item: currentItem }),
                slots.remoteDeployStage?.({ item: currentItem }),
                slots.deploymentPolicyId?.({ item: currentItem }),
                slots.installAfterTime?.({ item: currentItem }),
                slots.expireTime?.({ item: currentItem }),
              ]),
            ]),
          ])
      },
    },
    MInput: {
      name: 'MInput',
      props: ['modelValue'],
      emits: ['update:modelValue', 'change'],
      setup(_, { slots }) {
        return () => h('div', slots.prefix?.())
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
  const mountIt = (props = {}) =>
    mount(AssetConfigurationArchivedDrawer, { props, global: { stubs } })

  beforeEach(() => {
    vi.clearAllMocks()
    currentItem = row()
  })

  it('renders cells with placeholders for zero dates and formatted otherwise', () => {
    const w = mountIt()
    const cells = w.findAll('td').map((c) => c.text())
    expect(cells[1]).toBe('deployed')
    expect(cells[3]).toBe('01/01/2024')
    expect(cells[4]).toBe('---')
  })

  it('shows --- for an empty status and zero install time', () => {
    currentItem = row({ remoteDeployStage: '', installAfterTime: 0, expireTime: 5 })
    const cells = mountIt()
      .findAll('td')
      .map((c) => c.text())
    expect(cells[1]).toBe('---')
    expect(cells[3]).toBe('---')
    expect(cells[4]).toBe('01/01/2024')
  })

  it('links the name to the view route only for non archived rows', () => {
    const w = mountIt({ moduleName: 'usb_configuration' })
    expect(w.findComponent({ name: 'ResourceListTitle' }).props('link')).toMatchObject({
      name: 'asset-management.asset-configuration-view',
      params: { id: 4, configType: 'usb_configuration' },
    })
    currentItem = row({ archived: true })
    const archived = mountIt()
    expect(archived.findComponent({ name: 'ResourceListTitle' }).props('link')).toBeUndefined()
  })

  it('passes the deployment policy id to the picker', () => {
    expect(mountIt().findComponent({ name: 'DeploymentPolicyPicker' }).props('value')).toBe(2)
  })

  it('search box updates the term used by the fetcher and refreshes the list', async () => {
    const w = mountIt()
    const input = w.findComponent({ name: 'MInput' })
    input.vm.$emit('update:modelValue', 'abc')
    input.vm.$emit('change')
    expect(refreshList).toHaveBeenCalled()
    await w.findComponent({ name: 'FlotoCrudContainer' }).props('fetchFn')(5, 0)
    expect(searchAssetConfigurationApi.mock.calls[0][1]).toEqual({
      archived: true,
      displayName: 'abc',
    })
  })

  it('opens from the trigger link, hides via drawer event and cancel button', async () => {
    vi.useFakeTimers()
    const w = mountIt()
    await w.find('a').trigger('click')
    vi.advanceTimersByTime(200)
    await w.vm.$nextTick()
    expect(w.findComponent({ name: 'FlotoDrawer' }).props('open')).toBe(true)
    w.findComponent({ name: 'FlotoDrawer' }).vm.$emit('hide')
    vi.advanceTimersByTime(400)
    await w.vm.$nextTick()
    expect(w.findComponent({ name: 'FlotoDrawer' }).props('open')).toBe(false)
    vi.useRealTimers()
    await w
      .findAll('button')
      .find((b) => b.text() === 'cancel')
      .trigger('click')
    expect(hide).toHaveBeenCalled()
  })
})
