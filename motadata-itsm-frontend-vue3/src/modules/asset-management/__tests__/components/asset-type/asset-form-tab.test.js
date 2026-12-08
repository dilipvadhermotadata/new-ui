import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
    currentRoute: { value: { params: {}, query: { moduleName: 'asset' }, meta: {} } },
  }),
  useRoute: () => ({ params: {}, query: { moduleName: 'asset' }, meta: {}, name: '' }),
}))
vi.mock('@/constants', () => ({
  default: { ASSET: 'asset', CMDB: 'cmdb' },
}))
vi.mock('@/modules/asset/helpers/asset', () => ({
  assetPropertyMap: vi.fn(() => ({ cpu: 'CPU', disk: 'Disk' })),
  assetComponentMap: vi.fn(() => ({ monitor: 'Monitor' })),
}))
vi.mock('@/modules/asset/helpers/asset-custom-fields', () => ({
  customFieldAttributesTypePrefix: vi.fn(() => 'asset'),
}))
vi.mock('../../../components/asset-type/asset-custom-form.vue', () => ({
  default: {
    name: 'AssetCustomForm',
    props: ['moduleName', 'filedAttributes', 'type', 'accordianView'],
    template: '<div />',
  },
}))

import AssetFormTab from '../../../components/asset-type/asset-form-tab.vue'

describe('AssetFormTab', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without error', () => {
    const wrapper = shallowMount(AssetFormTab, {
      props: { resourceId: 1, assetConfigInfo: { property: [], component: [] } },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts resourceId prop', () => {
    const wrapper = shallowMount(AssetFormTab, {
      props: { resourceId: 42, assetConfigInfo: { property: [], component: [] } },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('resourceId')).toBe(42)
  })

  it('accepts assetConfigInfo prop', () => {
    const assetConfigInfo = { property: ['cpu'], component: [] }
    const wrapper = shallowMount(AssetFormTab, {
      props: { resourceId: 1, assetConfigInfo },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('assetConfigInfo')).toEqual(assetConfigInfo)
  })

  it('handles property tabs from assetConfigInfo', () => {
    const wrapper = shallowMount(AssetFormTab, {
      props: { resourceId: 1, assetConfigInfo: { property: ['cpu', 'disk'], component: [] } },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })
})

describe('AssetFormTab tab behaviour', () => {
  const build = (info = { property: ['cpu', 'eosl_property_group'], component: ['monitor'] }) =>
    mount(AssetFormTab, {
      props: { resourceId: 7, assetConfigInfo: info },
      global: {
        plugins: [createPinia()],
        stubs: {
          PropertyComponentProvider: { template: '<div><slot /></div>' },
          MCollapsePanel: { template: '<div><slot name="header" /><slot /></div>' },
          MTabPane: { template: '<div class="pane"><slot /></div>' },
        },
      },
    })

  const form = (w) => w.findComponent({ name: 'AssetCustomForm' })
  const paneTitles = (w) => w.findAll('.pane').map((p) => p.attributes('tab'))

  it('builds property tabs (without eosl group) plus custom and component groups', () => {
    const wrapper = build()
    expect(paneTitles(wrapper)).toEqual(['CPU', 'custom', 'Monitor'])
    expect(wrapper.text()).toContain('asset properties')
    expect(wrapper.text()).toContain('asset components')
    expect(form(wrapper).props('type')).toBe('cpu')
  })

  it('omits the components group when none exist', () => {
    const wrapper = build({ property: ['cpu'], component: [] })
    expect(wrapper.text()).toContain('asset properties')
    expect(wrapper.text()).not.toContain('asset components')
  })

  it('selecting a property tab sets property field attributes', async () => {
    const wrapper = build({ property: ['cpu', 'disk'], component: ['monitor'] })
    wrapper.findComponent({ name: 'MTab' }).vm.$emit('change', 'disk')
    await flushPromises()
    expect(form(wrapper).props('filedAttributes')).toEqual({
      model: 'asset',
      assetTypeId: 7,
      assetPropertyType: 'disk',
      assetComponentType: '',
    })
  })

  it('selecting a component tab sets component field attributes', async () => {
    const wrapper = build()
    wrapper.findComponent({ name: 'MTab' }).vm.$emit('change', 'monitor')
    await flushPromises()
    expect(form(wrapper).props('filedAttributes')).toEqual({
      model: 'asset',
      assetTypeId: 7,
      assetPropertyType: '',
      assetComponentType: 'monitor',
    })
  })

  it('selecting custom clears both property and component types', async () => {
    const wrapper = build()
    wrapper.findComponent({ name: 'MTab' }).vm.$emit('change', 'custom')
    await flushPromises()
    expect(form(wrapper).props('filedAttributes')).toEqual({
      model: 'asset',
      assetTypeId: 7,
      assetPropertyType: '',
      assetComponentType: '',
    })
  })

  // An unknown tab renders no form, so the retained attributes are only reachable directly.
  it('an unknown tab leaves the previous field attributes untouched', async () => {
    const wrapper = build()
    const before = { ...wrapper.vm.$.setupState.filedAttributes }
    wrapper.findComponent({ name: 'MTab' }).vm.$emit('change', 'nope')
    await flushPromises()
    expect(wrapper.vm.$.setupState.filedAttributes).toEqual(before)
    expect(form(wrapper).exists()).toBe(false)
  })

  it('opening another collapse panel switches to its first tab', async () => {
    const wrapper = build()
    wrapper.findComponent({ name: 'MCollapse' }).vm.$emit('change', 'components')
    await flushPromises()
    expect(form(wrapper).props('type')).toBe('monitor')
    expect(form(wrapper).props('filedAttributes').assetComponentType).toBe('monitor')
  })

  it('renders the custom form for the active tab and re-inits on config change', async () => {
    const wrapper = build()
    expect(wrapper.findAllComponents({ name: 'AssetCustomForm' }).length).toBeGreaterThan(0)
    await wrapper.setProps({ assetConfigInfo: { property: ['disk'], component: [] } })
    expect(form(wrapper).props('type')).toBe('disk')
  })
})
