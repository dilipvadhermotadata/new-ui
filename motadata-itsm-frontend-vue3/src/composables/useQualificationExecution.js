import { computed } from 'vue'
import { useDepartmentStore } from '@state/department/departmentStore'
import { useLocationStore } from '@state/location/locationStore'
import { useCategoryStore } from '@state/category/categoryStore'
import { useAssetTypeStore } from '@state/asset-type/assetTypeStore'
import { useAuthStore } from '@state/auth/authStore'

/**
 * Composable to replace Vuex store access in qualification execution
 * Provides access to department, location, category, and asset type data
 */
export function useQualificationExecution() {
  // Initialize Pinia stores
  const departmentStore = useDepartmentStore()
  const locationStore = useLocationStore()
  const categoryStore = useCategoryStore()
  const assetTypeStore = useAssetTypeStore()
  const authStore = useAuthStore()

  // Computed properties to replace Vuex getters
  const departmentOptions = computed(() => {
    return departmentStore.departmentOptions || []
  })

  const locationOptions = computed(() => {
    return locationStore.locationOptions || []
  })

  const categoryOptions = computed(() => {
    return categoryStore.categories || []
  })

  const assetTypeOptions = computed(() => {
    return assetTypeStore.assetTypes || []
  })

  const currentUser = computed(() => {
    return authStore.user
  })

  // Helper function to get category options by module
  const getCategoryOptionsByModule = (moduleName) => {
    return categoryStore.categories[moduleName] || []
  }

  // Helper function to get current user with field value details
  const getCurrentUserWithDetails = () => {
    const user = currentUser.value
    if (!user) return null

    return {
      ...user,
      ...(user.fieldValueDetails ? { ...user.fieldValueDetails } : {}),
      groups: (user.requesterGroupId || []).concat([0]),
    }
  }

  return {
    // Store instances for direct access if needed
    departmentStore,
    locationStore,
    categoryStore,
    assetTypeStore,
    authStore,

    // Computed properties (replacing Vuex getters)
    departmentOptions,
    locationOptions,
    categoryOptions,
    assetTypeOptions,
    currentUser,

    // Helper functions
    getCategoryOptionsByModule,
    getCurrentUserWithDetails,
  }
}
