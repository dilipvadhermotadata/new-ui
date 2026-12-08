import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))
vi.mock('../../../../app-instance-api', () => ({
  getAppInstancesApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
  deleteAppInstanceApi: vi.fn().mockResolvedValue({}),
  updateAppInstanceApi: vi.fn().mockResolvedValue({ id: 1 }),
  createAppInstanceApi: vi.fn().mockResolvedValue({ id: 2 }),
}))
vi.mock('./app-instance-form.vue', () => ({
  default: { name: 'AppInstanceForm', template: '<div />' },
}))

import AppInstanceList from '../app-instance-list.vue'
import {
  getAppInstancesApi,
  deleteAppInstanceApi,
  updateAppInstanceApi,
  createAppInstanceApi,
} from '../../../../app-instance-api'

describe('AppInstanceList', () => {
  const defaultProps = {
    resourceId: 10,
    resource: { dynamicProperties: [] },
  }
  beforeEach(() => { vi.clearAllMocks() })

  function createWrapper(props = {}) {
    return shallowMount(AppInstanceList, { props: { ...defaultProps, ...props } })
  }

  it('renders without errors', () => {
    expect(createWrapper().exists()).toBe(true)
  })

  it('tableColumns computed includes name and actions', () => {
    const cols = createWrapper().vm.$.setupState.tableColumns
    expect(cols.map((c) => c.key)).toContain('name')
    expect(cols.map((c) => c.key)).toContain('actions')
  })

  it('dynamicColums filters resource.dynamicProperties by previewInList', () => {
    const wrapper = createWrapper({
      resource: {
        dynamicProperties: [
          { previewInList: true, displayName: 'Col A', name: 'colA' },
          { previewInList: false, displayName: 'Col B', name: 'colB' },
        ],
      },
    })
    expect(wrapper.vm.$.setupState.dynamicColums).toHaveLength(1)
    expect(wrapper.vm.$.setupState.dynamicColums[0].key).toBe('colA')
  })

  it('getAppInstances calls API with resourceId', async () => {
    const wrapper = createWrapper()
    await wrapper.vm.$.setupState.getAppInstances(10, 0)
    expect(getAppInstancesApi).toHaveBeenCalledWith({}, 10, 10, 0)
  })

  it('deleteAppInstance calls deleteAppInstanceApi with id', async () => {
    const wrapper = createWrapper()
    await wrapper.vm.$.setupState.deleteAppInstance({ id: 5 })
    expect(deleteAppInstanceApi).toHaveBeenCalledWith(5)
  })

  it('updateAppInstance calls updateAppInstanceApi', async () => {
    const wrapper = createWrapper()
    await wrapper.vm.$.setupState.updateAppInstance({ id: 1, name: 'upd' })
    expect(updateAppInstanceApi).toHaveBeenCalledWith({ id: 1, name: 'upd' })
  })

  it('addAppInstance calls createAppInstanceApi with resourceId', async () => {
    const wrapper = createWrapper()
    await wrapper.vm.$.setupState.addAppInstance({ name: 'new', instanceData: {} })
    expect(createAppInstanceApi).toHaveBeenCalledWith({ name: 'new', instanceData: {} }, 10)
  })
})
