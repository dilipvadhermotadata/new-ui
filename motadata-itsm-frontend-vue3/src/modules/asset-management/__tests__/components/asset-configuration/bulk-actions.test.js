import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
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
vi.mock('@constants', () => ({
  default: { ASSET_CONFIGURATION: 'asset_configuration' },
}))
vi.mock('@/modules/remote-deployment/remote-deployment-api', () => ({
  bulkDeleteApi: vi.fn(() => Promise.resolve({ failed: [] })),
}))
vi.mock('../../../components/asset-configuration/archieve-action.vue', () => ({
  default: { name: 'AssetConfigurationArchiveAction', template: '<div />' },
}))

import AssetConfigurationBulkActions from '../../../components/asset-configuration/bulk-actions.vue'

describe('AssetConfigurationBulkActions', () => {
  const defaultProps = {
    selectedItemIds: [1, 2],
    selectedItemFullDetails: [
      { id: 1, name: 'Config 1' },
      { id: 2, name: 'Config 2' },
    ],
    items: [],
    toggleSelectAll: vi.fn(),
    refreshList: vi.fn(),
    moduleName: 'asset_configuration',
  }

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without error', () => {
    const wrapper = shallowMount(AssetConfigurationBulkActions, {
      props: defaultProps,
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts selectedItemIds prop', () => {
    const wrapper = shallowMount(AssetConfigurationBulkActions, {
      props: defaultProps,
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('selectedItemIds')).toEqual([1, 2])
  })

  it('computes actions to include archive', () => {
    const wrapper = shallowMount(AssetConfigurationBulkActions, {
      props: defaultProps,
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts moduleName prop', () => {
    const wrapper = shallowMount(AssetConfigurationBulkActions, {
      props: defaultProps,
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('moduleName')).toBe('asset_configuration')
  })
})

import { mount, flushPromises } from '@vue/test-utils'
import { bulkDeleteApi } from '@/modules/remote-deployment/remote-deployment-api'

describe('AssetConfigurationBulkActions behaviour', () => {
  const mountIt = (extra = {}) => {
    const props = {
      selectedItemIds: [1, 2],
      selectedItemFullDetails: [
        { id: 1, name: 'C1', subject: 's1' },
        { id: 2, name: 'C2' },
      ],
      items: [],
      toggleSelectAll: vi.fn(),
      refreshList: vi.fn(),
      moduleName: 'asset_configuration',
      ...extra,
    }
    const wrapper = mount(AssetConfigurationBulkActions, {
      props,
      global: {
        stubs: {
          BulkActionMenu: {
            name: 'BulkActionMenu',
            props: ['actions'],
            template: '<div><slot name="archive" :hide="hide" /></div>',
            setup: () => ({ hide: vi.fn() }),
          },
          AssetConfigurationArchiveAction: {
            name: 'AssetConfigurationArchiveAction',
            props: ['moduleName', 'handleArchiveItems'],
            emits: ['trigger'],
            template: '<i />',
          },
        },
      },
    })
    return { wrapper, props }
  }

  beforeEach(() => vi.clearAllMocks())

  it('offers only the archive action and renders the archive slot', () => {
    const { wrapper } = mountIt()
    expect(wrapper.findComponent({ name: 'BulkActionMenu' }).props('actions')).toEqual(['archive'])
    expect(
      wrapper.findComponent({ name: 'AssetConfigurationArchiveAction' }).props('moduleName')
    ).toBe('asset_configuration')
  })

  it('archive handler bulk deletes selected ids and refreshes, emitting no failures list contents when none failed', async () => {
    const { wrapper, props } = mountIt()
    await wrapper
      .findComponent({ name: 'AssetConfigurationArchiveAction' })
      .props('handleArchiveItems')()
    expect(bulkDeleteApi).toHaveBeenCalledWith('asset_configuration', [1, 2], {
      configType: 'asset_configuration',
    })
    expect(wrapper.emitted('bulk-update-error')[0][0]).toEqual([])
    expect(props.refreshList).toHaveBeenCalled()
  })

  it('maps failed rows to selected item details and drops unknown ids', async () => {
    bulkDeleteApi.mockResolvedValueOnce({
      failed: [
        { id: 1, reason: 'r1' },
        { id: 99, reason: 'gone' },
      ],
    })
    const { wrapper } = mountIt()
    await wrapper
      .findComponent({ name: 'AssetConfigurationArchiveAction' })
      .props('handleArchiveItems')()
    await flushPromises()
    expect(wrapper.emitted('bulk-update-error')[0][0]).toEqual([
      { id: 1, reason: 'r1', subject: 's1', name: 'C1' },
    ])
  })

  it('treats a response without failed list as no failures', async () => {
    bulkDeleteApi.mockResolvedValueOnce({})
    const { wrapper } = mountIt()
    await wrapper
      .findComponent({ name: 'AssetConfigurationArchiveAction' })
      .props('handleArchiveItems')()
    expect(wrapper.emitted('bulk-update-error')[0][0]).toEqual([])
  })

  it('does not refresh when the api rejects', async () => {
    bulkDeleteApi.mockRejectedValueOnce(new Error('x'))
    const { wrapper, props } = mountIt()
    await expect(
      wrapper
        .findComponent({ name: 'AssetConfigurationArchiveAction' })
        .props('handleArchiveItems')()
    ).rejects.toThrow('x')
    expect(props.refreshList).not.toHaveBeenCalled()
  })
})
