<template>
  <FlotoDropdownPicker
    v-bind="$attrs"
    :options="options"
    :searchable="searchable"
    :model-value="modelValue"
    @update:modelValue="handleUpdate"
  />
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import SortBy from 'lodash/sortBy'
import { searchCategoriesApi } from '../../modules/category/category-api'
import { buildRelationalQualificationStructure } from '../../data/qualification'
import { useCategoryComputed, useCategoryMethods } from '@/state/category'

// Props
const props = defineProps({
  searchable: {
    type: Boolean,
    default: true,
  },
  modelValue: {
    type: [Array, Number, String],
    default: null,
  },
})

// Emits
const emit = defineEmits(['update:modelValue'])

// Handle model value updates
const handleUpdate = (value) => {
  emit('update:modelValue', value)
}

// Data
const unassignedValue = 0
const archivedOptions = ref([])
const serviceCatalogCategories = ref([])

// Store methods
const { getCategoriesByModule } = useCategoryComputed()
const { fetchCategories } = useCategoryMethods()

// Computed
const options = computed(() => {
  const list = serviceCatalogCategories.value || []
  const sortedOptions = SortBy(list, 'order')
  return sortedOptions
    .map((c) => ({
      text: c.name,
      label: c.name,
      key: c.id,
      id: c.id,
    }))
    .concat(archivedOptions.value)
})

// Methods
const fetchMissingCategories = async (missingCategories) => {
  try {
    const data = await searchCategoriesApi(
      'service_catalog',
      {
        quals: [buildRelationalQualificationStructure('id', 'in', missingCategories, 'long', 'db')],
      },
      undefined,
      undefined,
      { archived: true }
    )

    archivedOptions.value = Object.freeze(
      (data.items || []).map((c) => ({
        text: c.name,
        label: c.name,
        key: c.id,
        id: c.id,
        disabled: c.archived || c.disabled,
      }))
    )
  } catch (error) {
    console.error('Error fetching missing categories:', error)
  }
}

const checkForMissingCategories = (value) => {
  if (value) {
    const v = Array.isArray(value) ? value : [value]
    const allAvailableUserIds = options.value.map((u) => u.id)
    const missingCategories = v.filter((userId) => allAvailableUserIds.indexOf(userId) === -1)
    if (missingCategories.length) {
      fetchMissingCategories(missingCategories)
    }
  }
}

// Fetch categories on mount
const loadCategories = async () => {
  await fetchCategories('service_catalog')
  // After fetching, get the categories from the store
  const categoriesGetter = getCategoriesByModule.value
  if (categoriesGetter) {
    serviceCatalogCategories.value = categoriesGetter('service_catalog') || []
  }
}

// Lifecycle
onMounted(async () => {
  await loadCategories()
  checkForMissingCategories(props.modelValue)
})

// Watch for prop changes
watch(
  () => props.modelValue,
  (newValue) => {
    checkForMissingCategories(newValue)
  }
)

// Watch for store updates
watch(
  getCategoriesByModule,
  (newGetter) => {
    if (newGetter) {
      serviceCatalogCategories.value = newGetter('service_catalog') || []
    }
  },
  { immediate: true }
)
</script>
