import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('lodash/cloneDeep', () => ({ default: (v) => JSON.parse(JSON.stringify(v)) }))
vi.mock('@components/sortable/sortable-list.vue', () => ({
  default: { template: '<div />', name: 'SortableList' },
}))
vi.mock('@components/sortable/sortable-list-item.vue', () => ({
  default: { template: '<div />', name: 'SortableListItem' },
}))

const mockUpdateLocationsApi = vi.fn().mockResolvedValue({})

vi.mock('../../../location-api', () => ({
  updateLocationsApi: (...a) => mockUpdateLocationsApi(...a),
}))

import SortDrawer from '../../location/sort-drawer.vue'

function mount(props = {}) {
  return shallowMount(SortDrawer, {
    props: {
      parentNode: { id: 1, name: 'Root' },
      open: true,
      sortableItems: [],
      ...props,
    },
  })
}

describe('SortDrawer (location) component', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    expect(mount().exists()).toBe(true)
  })

  it('initializes sortedChildren from sortableItems', () => {
    const wrapper = mount({
      sortableItems: [
        { id: 1, name: 'A' },
        { id: 2, name: 'B' },
      ],
    })
    expect(wrapper.vm.sortedChildren).toHaveLength(2)
  })

  it('handleOrderChange updates sortedChildren', () => {
    const wrapper = mount()
    wrapper.vm.handleOrderChange({ items: [{ id: 3, name: 'C' }] })
    expect(wrapper.vm.sortedChildren).toEqual([{ id: 3, name: 'C' }])
  })

  it('handleSubmit calls updateLocationsApi', async () => {
    const wrapper = mount({ sortableItems: [{ id: 1, name: 'A' }] })
    wrapper.vm.handleSubmit()
    await new Promise((r) => setTimeout(r, 0))
    expect(mockUpdateLocationsApi).toHaveBeenCalledWith([{ id: 1, name: 'A' }])
  })

  it('emits update-root when rootSorting=true after submit', async () => {
    const wrapper = mount({ rootSorting: true, sortableItems: [{ id: 1, name: 'A' }] })
    wrapper.vm.handleSubmit()
    await new Promise((r) => setTimeout(r, 0))
    expect(wrapper.emitted('update-root')).toBeTruthy()
  })

  it('emits update-children when rootSorting=false after submit', async () => {
    const wrapper = mount({ rootSorting: false, sortableItems: [{ id: 1, name: 'A' }] })
    wrapper.vm.handleSubmit()
    await new Promise((r) => setTimeout(r, 0))
    expect(wrapper.emitted('update-children')).toBeTruthy()
  })
})
