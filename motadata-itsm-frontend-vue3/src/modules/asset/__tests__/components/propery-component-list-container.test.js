import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useRoute: () => ({
    params: { assetType: 'asset_hardware', id: '1' },
    query: {},
    meta: {},
    name: 'asset',
  }),
}))

vi.mock('../../components/propery-component-list/property-component-provider.vue', () => ({
  default: { name: 'PropertyComponentProvider', template: '<div><slot /></div>' },
}))

const { showCreateFormMock } = vi.hoisted(() => ({ showCreateFormMock: vi.fn() }))

vi.mock('../../components/propery-component-list/list-container.vue', () => ({
  default: {
    name: 'ListContainer',
    props: ['headerless'],
    template: '<div />',
    methods: { showCreateForm: showCreateFormMock },
  },
}))

import PropertyComponentListContainer from '../../components/propery-component-list/propery-component-list-container.vue'

describe('PropertyComponentListContainer', () => {
  const defaultProps = {
    resourceId: 1,
    resource: { id: 1, name: 'Test' },
    moduleName: 'asset_hardware',
    type: 'hardware',
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  const wrap = (overrides = {}) =>
    shallowMount(PropertyComponentListContainer, {
      props: { ...defaultProps, ...overrides },
      global: { renderStubDefaultSlot: true },
    })

  it('renders without errors', () => {
    const wrapper = wrap()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct component name', () => {
    const wrapper = wrap()
    expect(wrapper.vm.$options.name).toBe('PropertyComponentListContainer')
  })

  it('renders PropertyComponentProvider', () => {
    const wrapper = wrap()
    const provider = wrapper.findComponent({ name: 'PropertyComponentProvider' })
    expect(provider.exists()).toBe(true)
  })

  it('renders ListContainer', () => {
    const wrapper = wrap()
    const list = wrapper.findComponent({ name: 'ListContainer' })
    expect(list.exists()).toBe(true)
  })

  it('accepts required props', () => {
    const wrapper = wrap()
    expect(wrapper.props('resourceId')).toBe(1)
    expect(wrapper.props('moduleName')).toBe('asset_hardware')
    expect(wrapper.props('type')).toBe('hardware')
  })

  it('defaults canCreate to false', () => {
    const wrapper = wrap()
    expect(wrapper.props('canCreate')).toBe(false)
  })

  it('defaults canEdit to false', () => {
    const wrapper = wrap()
    expect(wrapper.props('canEdit')).toBe(false)
  })

  it('defaults canDelete to false', () => {
    const wrapper = wrap()
    expect(wrapper.props('canDelete')).toBe(false)
  })

  it('defaults searchable to false', () => {
    const wrapper = wrap()
    expect(wrapper.props('searchable')).toBe(false)
  })

  it('defaults asTable to false', () => {
    const wrapper = wrap()
    expect(wrapper.props('asTable')).toBe(false)
  })

  it('defaults hasActions to true', () => {
    const wrapper = wrap()
    expect(wrapper.props('hasActions')).toBe(true)
  })

  it('defaults headerless to false', () => {
    const wrapper = wrap()
    expect(wrapper.props('headerless')).toBe(false)
  })

  it('passes headerless through to ListContainer', () => {
    const wrapper = wrap({ headerless: true })
    expect(wrapper.findComponent({ name: 'ListContainer' }).props('headerless')).toBe(true)
  })

  it('exposes showCreateForm that delegates to the list ref', () => {
    const wrapper = shallowMount(PropertyComponentListContainer, {
      props: defaultProps,
      global: { renderStubDefaultSlot: true, stubs: { ListContainer: false } },
    })
    wrapper.vm.showCreateForm()
    expect(showCreateFormMock).toHaveBeenCalled()
  })
})
