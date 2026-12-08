/**
 * Test type: Component
 * Covers: views/main.vue — onMounted fetches category config,
 * onBeforeRouteLeave fetches categories + config (default REQUEST when no param).
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createRouter, createMemoryHistory } from 'vue-router'

const fetchCategoriesMock = vi.hoisted(() => vi.fn())
const fetchCategoryConfigMock = vi.hoisted(() => vi.fn())
const { mockOnBeforeRouteLeave } = vi.hoisted(() => ({
  mockOnBeforeRouteLeave: vi.fn(),
}))

vi.mock('@/state/category/helpers', () => ({
  useCategoryMethods: () => ({ fetchCategories: fetchCategoriesMock }),
  useCategoryConfigMethods: () => ({ fetchCategoryConfig: fetchCategoryConfigMock }),
}))

vi.mock('vue-router', async (importOriginal) => {
  const actual = await importOriginal()
  return {
    ...actual,
    onBeforeRouteLeave: mockOnBeforeRouteLeave,
  }
})

import Main from '../../views/main.vue'

const buildRouter = () =>
  createRouter({
    history: createMemoryHistory(),
    routes: [
      {
        path: '/',
        name: 'home',
        component: Main,
        children: [
          { path: '', name: 'category-list', component: { template: '<div />' } },
        ],
      },
      { path: '/other', name: 'other', component: { template: '<div />' } },
    ],
  })

describe('CategoryModule (main.vue)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('fetches the category hierarchy config on mount', () => {
    mount(Main, { global: { plugins: [buildRouter()] } })
    expect(fetchCategoryConfigMock).toHaveBeenCalledTimes(1)
  })

  it('does not call fetchCategories on initial mount', () => {
    mount(Main, { global: { plugins: [buildRouter()] } })
    expect(fetchCategoriesMock).not.toHaveBeenCalled()
  })

  it('renders FlotoModule + RouterView', () => {
    const wrapper = mount(Main, { global: { plugins: [buildRouter()] } })
    expect(wrapper.findComponent({ name: 'FlotoModule' }).exists()).toBe(true)
    expect(wrapper.findComponent({ name: 'RouterView' }).exists()).toBe(true)
  })

  it('on route leave, calls fetchCategories with REQUEST default and refreshes config', async () => {
    mount(Main, { global: { plugins: [buildRouter()] } })
    await flushPromises()
    fetchCategoryConfigMock.mockClear()

    const cb = mockOnBeforeRouteLeave.mock.calls[0][0]
    cb({ name: 'other' }, { name: 'category-list', params: {} })

    expect(fetchCategoriesMock).toHaveBeenCalledWith('request')
    expect(fetchCategoryConfigMock).toHaveBeenCalled()
  })

  it('on route leave, uses moduleName from from.params when present', async () => {
    mount(Main, { global: { plugins: [buildRouter()] } })
    await flushPromises()
    fetchCategoryConfigMock.mockClear()
    fetchCategoriesMock.mockClear()

    const cb = mockOnBeforeRouteLeave.mock.calls[0][0]
    cb({ name: 'leave' }, { name: 'inner', params: { moduleName: 'asset' } })

    expect(fetchCategoriesMock).toHaveBeenCalledWith('asset')
  })
})
