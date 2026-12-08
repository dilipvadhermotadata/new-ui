import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useConstants', () => ({
  useConstants: () => ({ ANNOUNCEMENT: 'announcement' }),
}))

vi.mock('@/state/technician/helpers', () => ({
  useTechnicianComputed: () => ({
    technician: { value: (id) => ({ id, name: `Tech ${id}` }) },
  }),
}))

vi.mock('@/components/search/sources', () => ({
  announcementListExcludeSearchParams: [],
}))

vi.mock('./announcement-view.vue', () => ({
  default: {
    name: 'AnnouncementView',
    props: ['announcement'],
    template: '<div class="announcement-view" />',
  },
}))

vi.mock('@/components/resource/resource-list-title.vue', () => ({
  default: {
    name: 'ResourceListTitle',
    props: ['subject', 'createdAt', 'requesterName'],
    template: '<div class="resource-list-title">{{ subject }}</div>',
  },
}))

import AnnouncementList from '../announcement-list.vue'

const defaultProps = {
  fetchFn: vi.fn().mockResolvedValue({
    items: [
      { id: 1, name: 'Ann 1', createdBy: 10, updatedAt: '2025-01-01' },
      { id: 2, name: 'Ann 2', createdBy: 20, updatedAt: '2025-01-02' },
    ],
    totalCount: 2,
  }),
  backLink: { name: 'home' },
  showOwner: false,
}

const mountComp = (props = {}) =>
  mount(AnnouncementList, {
    props: { ...defaultProps, ...props },
    global: {
      stubs: {
        FlotoCrudContainer: {
          name: 'FlotoCrudContainer',
          props: [
            'fetchFn',
            'asTable',
            'hideTableHeaders',
            'columns',
            'scrollable',
            'usePadding',
            'prependNewItem',
          ],
          template:
            '<div class="crud-container"><slot name="add-controls" :refreshList="() => {}" /><slot name="form-header" /><slot name="name" :item="{ id:1, name:\'Ann 1\', updatedAt:\'2025-01-01\', owner:{ name:\'Tech 10\' } }" :edit="() => {}" /></div>',
        },
      },
    },
  })

describe('AnnouncementList', () => {
  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts fetchFn, backLink, and showOwner props', () => {
    const wrapper = mountComp({ showOwner: true })
    expect(wrapper.exists()).toBe(true)
  })

  it('initializes searchCriterias with empty quals', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.searchCriterias).toEqual({
      quals: [],
      type: 'FlatQualificationRest',
    })
  })

  it('columns contains name key', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.columns).toEqual([{ key: 'name' }])
  })

  it('owner returns technician data for given id', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.owner(10)).toMatchObject({ id: 10, name: 'Tech 10' })
  })

  it('getAnnouncements calls fetchFn with searchCriterias', async () => {
    const fetchFn = vi.fn().mockResolvedValue({ items: [], totalCount: 0 })
    const wrapper = mountComp({ fetchFn })
    const state = wrapper.vm.$.setupState
    await state.getAnnouncements(10, 0)
    expect(fetchFn).toHaveBeenCalledWith({ quals: [], type: 'FlatQualificationRest' }, 10, 0)
  })

  it('getAnnouncements maps owner to items', async () => {
    const fetchFn = vi.fn().mockResolvedValue({
      items: [{ id: 1, name: 'A', createdBy: 5 }],
      totalCount: 1,
    })
    const wrapper = mountComp({ fetchFn })
    const state = wrapper.vm.$.setupState
    const result = await state.getAnnouncements(10, 0)
    expect(result.items[0].owner).toMatchObject({ id: 5, name: 'Tech 5' })
  })

  it('applyCriteria updates searchCriterias and calls refreshList', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const refreshList = vi.fn()
    const newCriteria = { quals: [{ field: 'name' }], type: 'FlatQualificationRest' }
    state.applyCriteria(newCriteria, refreshList)
    expect(state.searchCriterias).toEqual(newCriteria)
    expect(refreshList).toHaveBeenCalled()
  })

  it('moduleName is set from constants', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.moduleName).toBe('announcement')
  })
})
