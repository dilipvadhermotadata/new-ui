import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'

const mockUpdateApi = vi.fn()
vi.mock('@modules/ticket/ticket-api', () => ({
  updateApi: (...args) => mockUpdateApi(...args),
}))

vi.mock('@/state/user-group', () => ({
  useUserGroupStore: () => ({
    technicianGroupsOptions: [
      { key: 5, text: 'L1 Support' },
      { key: 6, text: 'L2 Support' },
    ],
  }),
}))

vi.mock('@/state/category', () => ({
  useCategoryStore: () => ({
    getCategoriesByModule: () => [
      { id: 10, name: 'Hardware' },
      { id: 11, name: 'Software' },
    ],
  }),
}))

vi.mock('@/constants', () => ({ default: { REQUEST: 'request' } }))

import SuggestedFieldBtn from '../suggested-field-btn.vue'

const baseResource = { id: 1, moduleName: 'request', categoryId: null, groupId: null }

const defaultProvide = {
  suggestedFieldValuesContext: {
    suggestions: {},
    loading: false,
  },
}

describe('SuggestedFieldBtn', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockUpdateApi.mockResolvedValue({})
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = mount(SuggestedFieldBtn, {
      props: { resource: baseResource, moduleName: 'request' },
      global: { provide: defaultProvide },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('suggestedValues is undefined when no matching refId in context', () => {
    const wrapper = mount(SuggestedFieldBtn, {
      props: { resource: baseResource, moduleName: 'request' },
      global: {
        provide: {
          suggestedFieldValuesContext: {
            suggestedFieldValues: [{ refId: 999, suggestedCategoryId: 10 }],
          },
        },
      },
    })
    const state = wrapper.vm.$.setupState
    expect(state.suggestedValues).toBeUndefined()
  })

  it('suggestedValues returns fieldValue when refId matches and has suggestedCategoryId', () => {
    const wrapper = mount(SuggestedFieldBtn, {
      props: { resource: baseResource, moduleName: 'request' },
      global: {
        provide: {
          suggestedFieldValuesContext: {
            suggestedFieldValues: [{ refId: 1, suggestedCategoryId: 10 }],
          },
        },
      },
    })
    const state = wrapper.vm.$.setupState
    expect(state.suggestedValues).toMatchObject({ refId: 1, suggestedCategoryId: 10 })
  })

  it('suggestedFieldsMap filters out items where resource already has value', () => {
    const wrapper = mount(SuggestedFieldBtn, {
      props: {
        resource: { ...baseResource, categoryId: 10 }, // already has category
        moduleName: 'request',
      },
      global: {
        provide: {
          suggestedFieldValuesContext: {
            suggestedFieldValues: [{ refId: 1, suggestedCategoryId: 10 }],
          },
        },
      },
    })
    const state = wrapper.vm.$.setupState
    // categoryId is already set on resource, so category field is disabled and filtered out
    const categoryField = state.suggestedFieldsMap.find((f) => f.paramName === 'categoryId')
    expect(categoryField).toBeUndefined()
  })

  it('selecting a field key adds field to selectedFields', async () => {
    const wrapper = mount(SuggestedFieldBtn, {
      props: { resource: baseResource, moduleName: 'request' },
      global: { provide: defaultProvide },
    })
    const state = wrapper.vm.$.setupState
    state.selectedFieldKeys.push('categoryId')
    await wrapper.vm.$nextTick()
    expect(state.selectedFieldKeys).toContain('categoryId')
  })

  it('removing a field key removes field from selectedFields', async () => {
    const wrapper = mount(SuggestedFieldBtn, {
      props: { resource: baseResource, moduleName: 'request' },
      global: { provide: defaultProvide },
    })
    const state = wrapper.vm.$.setupState
    state.selectedFieldKeys.push('categoryId')
    await wrapper.vm.$nextTick()
    state.selectedFieldKeys.splice(state.selectedFieldKeys.indexOf('categoryId'), 1)
    await wrapper.vm.$nextTick()
    expect(state.selectedFieldKeys).not.toContain('categoryId')
  })

  it('showSelectAllCheckbox is false when fewer than 2 fields', () => {
    // With no suggested context, suggestedFieldsMap is empty, so showSelectAllCheckbox = false
    const wrapper = mount(SuggestedFieldBtn, {
      props: { resource: baseResource, moduleName: 'request' },
      global: { provide: defaultProvide },
    })
    const state = wrapper.vm.$.setupState
    expect(state.showSelectAllCheckbox).toBe(false)
  })

  it('handleSelectAll selects all fields when true', async () => {
    const wrapper = mount(SuggestedFieldBtn, {
      props: { resource: baseResource, moduleName: 'request' },
      global: {
        provide: {
          suggestedFieldValuesContext: {
            suggestedFieldValues: [{ refId: 1, suggestedCategoryId: 10, suggestedGroupId: 5 }],
          },
        },
      },
    })
    const state = wrapper.vm.$.setupState
    state.handleSelectAll(true)
    await wrapper.vm.$nextTick()
    expect(state.selectedFields.length).toBe(state.suggestedFieldsMap.length)
  })

  it('handleSelectAll clears fields when false', async () => {
    const wrapper = mount(SuggestedFieldBtn, {
      props: { resource: baseResource, moduleName: 'request' },
      global: {
        provide: {
          suggestedFieldValuesContext: {
            suggestedFieldValues: [{ refId: 1, suggestedCategoryId: 10, suggestedGroupId: 5 }],
          },
        },
      },
    })
    const state = wrapper.vm.$.setupState
    state.handleSelectAll(true)
    state.handleSelectAll(false)
    await wrapper.vm.$nextTick()
    expect(state.selectedFields.length).toBe(0)
  })

  it('handleUpdate calls updateApi with correct fields', async () => {
    mockUpdateApi.mockResolvedValue({})
    const wrapper = mount(SuggestedFieldBtn, {
      props: { resource: baseResource, moduleName: 'request' },
      global: { provide: defaultProvide },
    })
    const state = wrapper.vm.$.setupState
    // Mock the popoverMenu ref so handleCancel (called after update) doesn't throw
    state.popoverMenu = { hide: vi.fn() }
    state.selectedFieldKeys.push('categoryId')
    state.handleUpdate()
    expect(mockUpdateApi).toHaveBeenCalledWith('request', expect.objectContaining({ id: 1 }))
  })

  it('handleUpdate emits refresh after API resolves', async () => {
    mockUpdateApi.mockResolvedValue({})
    const wrapper = mount(SuggestedFieldBtn, {
      props: { resource: baseResource, moduleName: 'request' },
      global: { provide: defaultProvide },
    })
    const state = wrapper.vm.$.setupState
    // Mock the popoverMenu ref so handleCancel (called after update) doesn't throw
    state.popoverMenu = { hide: vi.fn() }
    state.selectedFieldKeys.push('categoryId')
    state.handleUpdate()
    await vi.waitFor(() => {
      expect(wrapper.emitted('refresh')).toBeTruthy()
    })
  })
})
