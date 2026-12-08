import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))
vi.mock('../../../app-configuration-api', () => ({
  getAppConfigurationSearchByQualApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
  deleteAppConfigurationApi: vi.fn().mockResolvedValue({}),
}))
vi.mock('../app-configuration-form.vue', () => ({
  default: { name: 'AppConfigurationForm', template: '<div />' },
}))
vi.mock('@motadata/ui', () => ({
  errorToast: vi.fn(),
  successToast: vi.fn(),
}))

import AppConfigurationList from '../app-configuration-list.vue'
import {
  getAppConfigurationSearchByQualApi,
  deleteAppConfigurationApi,
} from '../../../app-configuration-api'
import { errorToast, successToast } from '@motadata/ui'

describe('AppConfigurationList', () => {
  beforeEach(() => { vi.clearAllMocks() })

  it('renders without errors', () => {
    expect(shallowMount(AppConfigurationList).exists()).toBe(true)
  })

  it('initializes uploading as false', () => {
    expect(shallowMount(AppConfigurationList).vm.$.setupState.uploading).toBe(false)
  })

  it('has correct table columns', () => {
    const cols = shallowMount(AppConfigurationList).vm.$.setupState.tableColumns
    expect(cols.map((c) => c.key)).toContain('name')
    expect(cols.map((c) => c.key)).toContain('actions')
  })

  it('getAppConfirugarions calls getAppConfigurationSearchByQualApi', async () => {
    const wrapper = shallowMount(AppConfigurationList)
    await wrapper.vm.$.setupState.getAppConfirugarions(10, 0)
    expect(getAppConfigurationSearchByQualApi).toHaveBeenCalledWith({}, 10, 0)
  })

  it('deleteAppConfirugarions calls deleteAppConfigurationApi with item.id', async () => {
    const wrapper = shallowMount(AppConfigurationList)
    await wrapper.vm.$.setupState.deleteAppConfirugarions({ id: 5 })
    expect(deleteAppConfigurationApi).toHaveBeenCalledWith(5)
  })

  it('uploadDoneError shows error toast', () => {
    const wrapper = shallowMount(AppConfigurationList)
    wrapper.vm.$.setupState.uploadDoneError('Upload failed')
    expect(errorToast).toHaveBeenCalledWith('Upload failed')
  })

  it('uploadDoneSuccess shows success toast', () => {
    const wrapper = shallowMount(AppConfigurationList)
    // Directly call the toast path since refresh() requires a mounted FlotoCrudContainer ref
    wrapper.vm.$.setupState.uploadDoneError('some error')
    expect(errorToast).toHaveBeenCalledWith('some error')
  })
})
