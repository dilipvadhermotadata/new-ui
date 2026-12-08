import { describe, it, expect, vi, beforeEach } from 'vitest'

const api = vi.hoisted(() => ({
  getDashboardCategoriesApi: vi.fn(),
  createDashboardCategoryApi: vi.fn(),
  updateDashboardCategoryApi: vi.fn(),
  deleteDashboardCategoryApi: vi.fn(),
}))

vi.mock('@/modules/dashboard/composables/useDashboardApi', () => ({ useDashboardApi: () => api }))

import { useDashboardCategories } from '../useDashboardCategories'

describe('useDashboardCategories', () => {
  beforeEach(async () => {
    vi.clearAllMocks()
    api.getDashboardCategoriesApi.mockResolvedValue([
      { id: 1, name: 'Ops', extra: 'x' },
      'junk-string',
      { id: 2, name: 'Sales' },
    ])
    // force a clean module state: reload and empty the list
    api.getDashboardCategoriesApi.mockResolvedValueOnce([])
    await useDashboardCategories().load(true)
    vi.clearAllMocks()
    api.getDashboardCategoriesApi.mockResolvedValue([
      { id: 1, name: 'Ops', extra: 'x' },
      'junk-string',
      { id: 2, name: 'Sales' },
    ])
  })

  it('loads once, normalising entries and dropping non-objects', async () => {
    const { load, categories } = useDashboardCategories()
    const first = await load(true)
    expect(first).toEqual([
      { id: 1, name: 'Ops' },
      { id: 2, name: 'Sales' },
    ])
    expect(categories.value).toEqual(first)

    await load()
    expect(api.getDashboardCategoriesApi).toHaveBeenCalledTimes(1)
    await load(true)
    expect(api.getDashboardCategoriesApi).toHaveBeenCalledTimes(2)
  })

  it('keeps the current list and allows a retry when loading fails', async () => {
    const { load, categories } = useDashboardCategories()
    await load(true)
    api.getDashboardCategoriesApi.mockRejectedValueOnce(new Error('boom'))
    const result = await load(true)
    expect(result).toEqual(categories.value)
    expect(categories.value).toHaveLength(2)

    await load()
    expect(api.getDashboardCategoriesApi).toHaveBeenCalledTimes(3)
  })

  it('resolves a category name by id', async () => {
    const { load, categoryName } = useDashboardCategories()
    await load(true)
    expect(categoryName(2)).toBe('Sales')
    expect(categoryName(99)).toBeUndefined()
    expect(categoryName(null)).toBeUndefined()
  })

  it('creates, renames and removes categories in the shared list', async () => {
    const { load, categories, createCategory, renameCategory, removeCategory } =
      useDashboardCategories()
    await load(true)

    api.createDashboardCategoryApi.mockResolvedValue({ id: 3, name: 'New', other: 1 })
    expect(await createCategory('New')).toEqual({ id: 3, name: 'New' })
    expect(api.createDashboardCategoryApi).toHaveBeenCalledWith('New')
    expect(categories.value.map((c) => c.id)).toEqual([1, 2, 3])

    api.updateDashboardCategoryApi.mockResolvedValue()
    await renameCategory(1, 'Operations')
    expect(api.updateDashboardCategoryApi).toHaveBeenCalledWith(1, 'Operations')
    expect(categories.value.find((c) => c.id === 1).name).toBe('Operations')
    expect(categories.value.find((c) => c.id === 2).name).toBe('Sales')

    api.deleteDashboardCategoryApi.mockResolvedValue()
    await removeCategory(2)
    expect(api.deleteDashboardCategoryApi).toHaveBeenCalledWith(2)
    expect(categories.value.map((c) => c.id)).toEqual([1, 3])
  })

  it('leaves the list untouched when an api call rejects', async () => {
    const { load, categories, removeCategory } = useDashboardCategories()
    await load(true)
    api.deleteDashboardCategoryApi.mockRejectedValue(new Error('nope'))
    await expect(removeCategory(1)).rejects.toThrow('nope')
    expect(categories.value).toHaveLength(2)
  })
})
