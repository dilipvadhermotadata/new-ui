import { ref, computed } from 'vue'
import { useDashboardApi } from './useDashboardApi'

// module-scoped: the sidebar, the manage list and the form all resolve ids against one list
const categories = ref([])
let pending = null

const normalise = (category) =>
  typeof category === 'object' ? { id: category.id, name: category.name } : null

/** Dashboard categories, loaded once and shared; boards carry only `categoryId`. */
export function useDashboardCategories() {
  const {
    getDashboardCategoriesApi,
    createDashboardCategoryApi,
    updateDashboardCategoryApi,
    deleteDashboardCategoryApi,
  } = useDashboardApi()

  const load = (force = false) => {
    if (pending && !force) return pending
    pending = getDashboardCategoriesApi()
      .then((list) => {
        categories.value = list.map(normalise).filter(Boolean)
        return categories.value
      })
      .catch(() => {
        pending = null
        return categories.value
      })
    return pending
  }

  const nameById = computed(() => new Map(categories.value.map((c) => [c.id, c.name])))
  const categoryName = (id) => (id ? nameById.value.get(id) : undefined)

  const createCategory = (name) =>
    createDashboardCategoryApi(name).then((created) => {
      const category = normalise(created)
      categories.value = [...categories.value, category]
      return category
    })

  const renameCategory = (id, name) =>
    updateDashboardCategoryApi(id, name).then(() => {
      categories.value = categories.value.map((c) => (c.id === id ? { ...c, name } : c))
    })

  const removeCategory = (id) =>
    deleteDashboardCategoryApi(id).then(() => {
      categories.value = categories.value.filter((c) => c.id !== id)
    })

  return { categories, load, categoryName, createCategory, renameCategory, removeCategory }
}
