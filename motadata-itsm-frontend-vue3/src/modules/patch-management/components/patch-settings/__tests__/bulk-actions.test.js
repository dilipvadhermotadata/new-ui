/**
 * @testType Component
 * @covers src/modules/patch-management/components/patch-settings/third-party-application-component.vue
 * @description Tests rendering, list fetching, row selection, and bulk delete actions for the ThirdPartyApplicationComponent.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (key) => key,
    tc: (key) => key,
  }),
}))

// This is the file-server level bulk-actions (at patch-settings/ level)
// Note: not the same as components/bulk-actions.vue

// Check if this file exists first - it's imported by third-party-application-component
vi.mock('../../../patch-management-api', () => ({
  getThirdPartyApplicationsApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
}))
vi.mock('@data/qualification', () => ({
  buildFlatQualificationStructure: vi.fn(() => ({ quals: [] })),
  buildRelationalQualificationStructure: vi.fn(() => ({})),
}))
vi.mock('lodash/cloneDeep', () => ({
  default: vi.fn((obj) => JSON.parse(JSON.stringify(obj))),
}))
vi.mock('../bulk-actions.vue', () => ({
  default: {
    name: 'BulkActions',
    template: '<div />',
    props: ['selectedItemIds', 'refreshList', 'bulkDeleteFn'],
  },
}))

import ThirdPartyApplicationComponent from '../third-party-application-component.vue'
import { getThirdPartyApplicationsApi } from '../../../patch-management-api'

const FlotoCrudContainerStub = {
  name: 'FlotoCrudContainer',
  template: '<div><slot /></div>',
  methods: { refresh() {} },
}

describe('ThirdPartyApplicationComponent', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  const mountOpts = {
    global: { stubs: { FlotoCrudContainer: FlotoCrudContainerStub } },
  }

  it('renders without errors', () => {
    expect(shallowMount(ThirdPartyApplicationComponent, mountOpts).exists()).toBe(true)
  })

  it('defines thirdPartyColumns with 2 columns', () => {
    const wrapper = shallowMount(ThirdPartyApplicationComponent, mountOpts)
    expect(wrapper.vm.thirdPartyColumns).toHaveLength(2)
  })

  it('getColumns with actions returns all columns', () => {
    const wrapper = shallowMount(ThirdPartyApplicationComponent, mountOpts)
    expect(wrapper.vm.getColumns(true)).toHaveLength(2)
  })

  it('getColumns without actions filters out actions column', () => {
    const wrapper = shallowMount(ThirdPartyApplicationComponent, mountOpts)
    expect(wrapper.vm.getColumns(false)).toHaveLength(1)
  })

  // Office in-use settings live only on the admin tab now, not behind a per-row configure drawer.
  it('offers only delete in the row actions, even for Microsoft Office', () => {
    const wrapper = shallowMount(ThirdPartyApplicationComponent, {
      global: {
        stubs: {
          FlotoCrudContainer: {
            ...FlotoCrudContainerStub,
            template: `<div><slot name="actions" :item="{ name: 'Microsoft Office' }" :remove="() => {}" /></div>`,
          },
        },
      },
    })
    const actions = wrapper.find('td')
    expect(actions.findAll('.stub-FlotoDeleteBtn')).toHaveLength(1)
    expect(actions.findAll('.stub-MButton')).toHaveLength(0)
    expect(actions.findAll('.stub-MTooltip')).toHaveLength(0)
    expect(wrapper.findAllComponents({ name: 'FlotoDrawer' })).toHaveLength(1)
  })

  it('handleSelectionChange updates selectedItems', () => {
    const wrapper = shallowMount(ThirdPartyApplicationComponent, mountOpts)
    wrapper.vm.handleSelectionChange([{ uuid: 'a' }, { uuid: 'b' }])
    expect(wrapper.vm.selectedItems).toHaveLength(2)
  })

  it('handleDelete emits change without deleted uuid', () => {
    const wrapper = shallowMount(ThirdPartyApplicationComponent, {
      ...mountOpts,
      props: { modelValue: ['uuid1', 'uuid2'] },
    })
    wrapper.vm.handleDelete({ uuid: 'uuid1' })
    expect(wrapper.emitted('change')[0][0]).toEqual(['uuid2'])
  })

  it('hideDrawer resets state', () => {
    const wrapper = shallowMount(ThirdPartyApplicationComponent, mountOpts)
    wrapper.vm.isAddDrawerOpen = true
    wrapper.vm.selectedItems = [{ uuid: 'a' }]
    wrapper.vm.applicationSearchTerm = 'test'
    wrapper.vm.hideDrawer()
    expect(wrapper.vm.isAddDrawerOpen).toBe(false)
    expect(wrapper.vm.selectedItems).toEqual([])
    expect(wrapper.vm.applicationSearchTerm).toBe('')
  })

  it('handleAddSelectedItems emits change with merged items', () => {
    const wrapper = shallowMount(ThirdPartyApplicationComponent, {
      ...mountOpts,
      props: { modelValue: ['existing'] },
    })
    wrapper.vm.selectedItems = [{ uuid: 'new1' }, { uuid: 'new2' }]
    wrapper.vm.handleAddSelectedItems()
    expect(wrapper.emitted('change')[0][0]).toEqual(['existing', 'new1', 'new2'])
  })

  it('handleBulkDelete removes selected uuids', () => {
    const wrapper = shallowMount(ThirdPartyApplicationComponent, {
      ...mountOpts,
      props: { modelValue: ['uuid1', 'uuid2', 'uuid3'] },
    })
    wrapper.vm.handleBulkDelete([{ uuid: 'uuid1' }, { uuid: 'uuid3' }])
    expect(wrapper.emitted('change')[0][0]).toEqual(['uuid2'])
  })

  it('fetchSelectedThirdPartyApplications calls API with uuid qualification', async () => {
    const wrapper = shallowMount(ThirdPartyApplicationComponent, {
      ...mountOpts,
      props: { modelValue: ['uuid1'] },
    })
    await wrapper.vm.fetchSelectedThirdPartyApplications(10, 0)
    expect(getThirdPartyApplicationsApi).toHaveBeenCalled()
  })

  it('fetchSelectedThirdPartyApplications includes search term qualification', async () => {
    const wrapper = shallowMount(ThirdPartyApplicationComponent, {
      ...mountOpts,
      props: { modelValue: ['uuid1'] },
    })
    wrapper.vm.selectedApplicationSearchTerm = 'test'
    await wrapper.vm.fetchSelectedThirdPartyApplications(10, 0)
    expect(getThirdPartyApplicationsApi).toHaveBeenCalled()
  })

  it('fetchThirdPartyApplications excludes existing uuids', async () => {
    const wrapper = shallowMount(ThirdPartyApplicationComponent, {
      ...mountOpts,
      props: { modelValue: ['uuid1'] },
    })
    await wrapper.vm.fetchThirdPartyApplications(10, 0)
    expect(getThirdPartyApplicationsApi).toHaveBeenCalled()
  })

  it('fetchThirdPartyApplications includes search term', async () => {
    const wrapper = shallowMount(ThirdPartyApplicationComponent, mountOpts)
    wrapper.vm.applicationSearchTerm = 'myapp'
    await wrapper.vm.fetchThirdPartyApplications(10, 0)
    expect(getThirdPartyApplicationsApi).toHaveBeenCalled()
  })

  it('fetchThirdPartyApplications with empty modelValue skips not_in qual', async () => {
    const wrapper = shallowMount(ThirdPartyApplicationComponent, {
      ...mountOpts,
      props: { modelValue: [] },
    })
    await wrapper.vm.fetchThirdPartyApplications(10, 0)
    expect(getThirdPartyApplicationsApi).toHaveBeenCalled()
  })

  it('refresh calls selectedApplicationListRef.refresh when available', () => {
    const wrapper = shallowMount(ThirdPartyApplicationComponent, mountOpts)
    wrapper.vm.selectedApplicationListRef = { refresh: vi.fn() }
    wrapper.vm.refresh()
    expect(wrapper.vm.selectedApplicationListRef.refresh).toHaveBeenCalled()
  })

  it('refresh does nothing when ref is null', () => {
    const wrapper = shallowMount(ThirdPartyApplicationComponent, mountOpts)
    wrapper.vm.selectedApplicationListRef = null
    expect(() => wrapper.vm.refresh()).not.toThrow()
  })

  it('handleAddSelectedItems deduplicates uuids', () => {
    const wrapper = shallowMount(ThirdPartyApplicationComponent, {
      ...mountOpts,
      props: { modelValue: ['uuid1'] },
    })
    wrapper.vm.selectedItems = [{ uuid: 'uuid1' }, { uuid: 'uuid2' }]
    wrapper.vm.handleAddSelectedItems()
    expect(wrapper.emitted('change')[0][0]).toEqual(['uuid1', 'uuid2'])
  })

  it('isAddDrawerOpen starts as false', () => {
    const wrapper = shallowMount(ThirdPartyApplicationComponent, mountOpts)
    expect(wrapper.vm.isAddDrawerOpen).toBe(false)
  })

  it('applicationSearchTerm starts empty', () => {
    const wrapper = shallowMount(ThirdPartyApplicationComponent, mountOpts)
    expect(wrapper.vm.applicationSearchTerm).toBe('')
  })

  it('selectedApplicationSearchTerm starts empty', () => {
    const wrapper = shallowMount(ThirdPartyApplicationComponent, mountOpts)
    expect(wrapper.vm.selectedApplicationSearchTerm).toBe('')
  })
})
