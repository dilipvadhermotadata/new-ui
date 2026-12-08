import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/composables/useCurrentModule', () => ({
  useCurrentModule: () => 'request',
}))

vi.mock('@data/search', () => ({
  transformSearchCriteriasForServer: vi.fn(() => ({ quals: [] })),
  transformSearchCriteriaForServer: vi.fn(() => ({ paramName: 'statusId', value: 1 })),
}))

vi.mock('@state/status/helpers', () => ({
  useStatusComputed: () => ({
    requestStatus: {
      value: [
        { key: 1, systemName: 'Open' },
        { key: 2, systemName: 'Closed' },
      ],
    },
  }),
  useStatusMethods: () => ({
    fetchRequestStatus: vi.fn(() => Promise.resolve()),
  }),
}))

vi.mock('@constants', () => ({
  default: { REQUEST: 'request' },
}))

vi.mock('../../../support-portal-api', () => ({
  getMyRequestsApi: vi.fn(() =>
    Promise.resolve({
      items: [{ id: 1, name: 'Request 1', statusId: 1 }],
      total: 1,
    })
  ),
}))

vi.mock('lodash/cloneDeep', () => ({
  default: vi.fn((v) => JSON.parse(JSON.stringify(v))),
}))

import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { nextTick } from 'vue'
import MyOpenRequests from '../my-open-requests.vue'
import { getMyRequestsApi } from '../../../support-portal-api'

const stubs = {
  FlotoLink: true,
  FlotoNoData: true,
  RequestItem: true,
  MDivider: true,
  MIcon: true,
}

function mountComponent() {
  return shallowMount(MyOpenRequests, { global: { stubs } })
}

describe('MyOpenRequests', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    expect(mountComponent().exists()).toBe(true)
  })

  it('component name is MyOpenRequests', () => {
    expect(mountComponent().vm.$options.name).toBe('MyOpenRequests')
  })

  it('myRequests starts as empty array', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.myRequests).toEqual([])
  })

  it('total starts as 0', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.total).toBe(0)
  })

  it('openStatusId computed returns the key of the Open status', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.openStatusId).toBe(1)
  })

  it('calls getMyRequestsApi on mount when openStatusId is available', async () => {
    mountComponent()
    await nextTick()
    await new Promise((r) => setTimeout(r, 0))
    expect(getMyRequestsApi).toHaveBeenCalled()
  })

  it('getMyOpenRequests populates myRequests with API items', async () => {
    const wrapper = mountComponent()
    await nextTick()
    await new Promise((r) => setTimeout(r, 0))
    await nextTick()
    expect(wrapper.vm.myRequests).toEqual([{ id: 1, name: 'Request 1', statusId: 1 }])
  })

  it('getMyOpenRequests sets total from API response', async () => {
    const wrapper = mountComponent()
    await nextTick()
    await new Promise((r) => setTimeout(r, 0))
    await nextTick()
    expect(wrapper.vm.total).toBe(1)
  })

  it('shows FlotoNoData when myRequests is empty', () => {
    const wrapper = mountComponent()
    // Initially empty
    expect(wrapper.findComponent({ name: 'FlotoNoData' }).exists()).toBe(true)
  })

  it('moduleName is REQUEST constant', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.moduleName).toBe('request')
  })
})
