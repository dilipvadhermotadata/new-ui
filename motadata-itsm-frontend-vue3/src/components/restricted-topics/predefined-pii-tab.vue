<template>
  <FlotoScrollView class="flex-1">
    <div class="px-2 py-2">
      <!-- Search Input -->
      <div class="mb-4">
        <MInput v-model="searchQuery" :placeholder="t('search')" :allow-clear="true">
          <template #suffix>
            <MIcon name="search" />
          </template>
        </MInput>
      </div>

      <!-- Loading State -->
      <div v-if="loading" class="flex items-center justify-center py-8">
        <MSpin size="large" />
        <span class="ml-2">{{ t('loading') }}</span>
      </div>

      <!-- Error State -->
      <div v-else-if="error" class="text-center py-8">
        <div class="text-error mb-2">{{ error }}</div>
        <MButton variant="default" @click="fetchPiiData">
          {{ t('retry') }}
        </MButton>
      </div>

      <!-- No Results State -->
      <FlotoNoData v-else-if="searchQuery && filteredPiiCategories.length === 0" size="small" />

      <!-- Content -->
      <MCollapse
        v-else
        v-model:activeKey="activeKeys"
        :accordion="false"
        :bordered="false"
        class="flex-1 size-large collapse-menu grey-header"
      >
        <MCollapsePanel v-for="category in filteredPiiCategories" :key="category.key">
          <template #header>
            <div class="flex items-center justify-between w-full">
              <div class="flex items-center">
                <div class="ml-2 flex items-center gap-6">
                  <h6 class="mb-0 font-500">{{ category.title }}</h6>
                  <div class="flex items-center">
                    <MCheckbox
                      :checked="isAllSelected(category.key)"
                      :indeterminate="isIndeterminate(category.key)"
                      :disabled="disabled"
                      @change="(checked) => toggleSelectAll(category.key, checked)"
                      @click.stop
                    >
                      {{ t('select_all') }}
                    </MCheckbox>
                    <p class="text-sm text-neutral-light">
                      ({{ getSelectedCount(category.key) }} of
                      {{ category.filteredIdentifiers.length }})
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </template>
          <MRow :gutter="16">
            <MCol
              v-for="identifier in category.filteredIdentifiers"
              :key="identifier.name"
              :span="12"
            >
              <MCard
                class="!mb-2 mt-4 predefined-card manage-pii-card hover:shadow-sm hover:cursor-pointer"
              >
                <div class="flex items-start gap-3">
                  <MCheckbox
                    :checked="isSelected(identifier.name)"
                    :disabled="disabled"
                    @change="(checked) => toggleIdentifier(identifier.name, checked)"
                    class="mt-1"
                  />
                  <div class="flex-1">
                    <div class="font-medium mb-1">
                      {{ identifier.displayName || identifier.name }}
                    </div>
                    <div class="text-sm text-secondary mb-2">
                      {{ identifier.description }}
                    </div>
                    <div class="flex items-center mt-6 gap-4">
                      <div class="flex items-center gap-2">
                        <!-- <span class="text-sm text-secondary"
                          >{{ t("scope") }}:</span
                        > -->
                        <div class="scope-picker-wrapper">
                          <FlotoDropdownPicker
                            :model-value="getIdentifierScope(identifier.name)"
                            :options="scopeOptions"
                            :disabled="disabled || !isSelected(identifier.name)"
                            :placeholder="t('select')"
                            :allow-clear="false"
                            as-input
                            @update:model-value="
                              (value) => updateIdentifierScope(identifier.name, value)
                            "
                          />
                        </div>
                      </div>
                      <div class="flex items-center gap-2">
                        <MRadioGroup
                          :model-value="getIdentifierAction(identifier.name)"
                          :disabled="disabled || !isSelected(identifier.name)"
                          :options="[
                            { label: t('mask'), value: 'mask' },
                            {
                              label: t('block'),
                              value: 'block',
                            },
                          ]"
                          as-button
                          @update:model-value="
                            (value) => updateIdentifierAction(identifier.name, value)
                          "
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </MCard>
            </MCol>
          </MRow>
        </MCollapsePanel>
      </MCollapse>
    </div>
  </FlotoScrollView>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'
import { ref, computed, watch, onMounted } from 'vue'
import { useModulesStore } from '@/state/modulesStore'
import { getPiiSupportedDataApi } from '@/modules/ai-management/ai-management-api'
import constants from '@/constants'

defineOptions({ name: 'PredefinedPiiTab' })

const props = defineProps({
  modelValue: {
    type: Array,
    default: () => [],
  },
  moduleName: {
    type: String,
    default: null,
  },
  disabled: {
    type: Boolean,
    default: false,
  },
})

const { t } = useI18n()
const modulesStore = useModulesStore()

const emit = defineEmits(['update:modelValue'])

const activeKeys = ref(['global']) // Global Identifiers expanded by default

// Search state
const searchQuery = ref('')

// API state
const loading = ref(false)
const error = ref(null)
const piiCategoriesData = ref([])

// Get module name - use prop if provided, otherwise get from store
const moduleName = computed(() => {
  return props.moduleName || modulesStore.currentModule?.getName() || 'ai-management'
})

// PII Categories configuration - now from API
const piiCategories = computed(() => {
  if (!piiCategoriesData.value || !piiCategoriesData.value.categories) {
    return []
  }
  return piiCategoriesData.value.categories
})

// Filtered PII Categories based on search query
const filteredPiiCategories = computed(() => {
  if (!searchQuery.value || !searchQuery.value.trim()) {
    // Return categories with all identifiers when no search
    return piiCategories.value.map((category) => ({
      ...category,
      filteredIdentifiers: category.identifiers || [],
    }))
  }

  const query = searchQuery.value.toLowerCase().trim()

  return piiCategories.value
    .map((category) => {
      // Filter identifiers by name or description
      const filteredIdentifiers = (category.identifiers || []).filter(
        (identifier) =>
          identifier.displayName?.toLowerCase().includes(query) ||
          identifier.name?.toLowerCase().includes(query) ||
          identifier.description?.toLowerCase().includes(query)
      )

      return {
        ...category,
        filteredIdentifiers,
      }
    })
    .filter((category) => category.filteredIdentifiers.length > 0)
})

// Selected identifiers state: { [id]: { action: 'mask' | 'blocked', scope: 'input' | 'output' | 'both' } }
const selectedIdentifiers = ref({})

// Scope options (same as advance tab)
const scopeOptions = computed(() => [
  { label: t('input') || 'Input', value: 'input' },
  { label: t('output') || 'Output', value: 'output' },
  { label: t('both') || 'Both', value: 'both' },
])

// Flag to prevent circular updates
let isInternalUpdate = false

// Fetch PII data from API
async function fetchPiiData() {
  if (loading.value) return // Prevent multiple simultaneous requests

  loading.value = true
  error.value = null

  try {
    const data = await getPiiSupportedDataApi(constants.AI_GOVERNANCE)
    // Handle different response formats
    if (data.categories) {
      piiCategoriesData.value = data
    } else if (Array.isArray(data)) {
      piiCategoriesData.value = { categories: data }
    } else {
      piiCategoriesData.value = data
    }
  } catch (err) {
    console.error('Failed to fetch PII data:', err)
    error.value = t('failed_to_load_pii_data') || 'Failed to load PII data. Please try again.'
    // Set empty data on error
    piiCategoriesData.value = { categories: [] }
  } finally {
    loading.value = false
  }
}

watch(
  () => props.modelValue,
  (newValue, oldValue) => {
    if (isInternalUpdate) {
      return
    }

    const existing = newValue || []
    const newSelectedIds = {}
    existing.forEach((item) => {
      // Use 'name' as the identifier key (matching API format)
      if (item.name) {
        newSelectedIds[item.name] = {
          action: item.mode || 'mask',
          scope: item.scope || 'input',
        }
      }
    })

    const currentIds = Object.keys(selectedIdentifiers.value).sort().join(',')
    const newIds = Object.keys(newSelectedIds).sort().join(',')
    if (currentIds !== newIds) {
      selectedIdentifiers.value = newSelectedIds
    }
  },
  { immediate: true }
)

// Fetch PII data on mount
onMounted(() => {
  if (piiCategories.value.length === 0) {
    fetchPiiData()
  }
})

function emitUpdate() {
  const allIdentifiers = piiCategories.value.flatMap((category) => category.identifiers || [])

  const selected = allIdentifiers
    .filter((identifier) => isSelected(identifier.name))
    .map((identifier) => ({
      name: identifier.name,
      mode: selectedIdentifiers.value[identifier.name]?.action || 'mask',
      scope: selectedIdentifiers.value[identifier.name]?.scope || 'input',
      type: 'predefined',
    }))

  isInternalUpdate = true
  emit('update:modelValue', selected)
  Promise.resolve().then(() => {
    isInternalUpdate = false
  })
}

function isSelected(id) {
  return !!selectedIdentifiers.value[id]
}

function getIdentifierAction(id) {
  if (isSelected(id)) {
    return selectedIdentifiers.value[id]?.action || 'mask'
  }
  return 'mask' // Return 'mask' even when not selected so it shows as default when checkbox is checked
}

function getIdentifierScope(id) {
  if (isSelected(id)) {
    return selectedIdentifiers.value[id]?.scope || 'input'
  }
  return 'input'
}

function toggleIdentifier(id, checked) {
  const newSelected = { ...selectedIdentifiers.value }
  if (checked) {
    newSelected[id] = { action: 'mask', scope: 'input' }
  } else {
    delete newSelected[id]
  }
  selectedIdentifiers.value = newSelected
  emitUpdate()
}

function updateIdentifierAction(id, value) {
  if (selectedIdentifiers.value[id]) {
    // Create a new object to ensure reactivity
    const newSelected = { ...selectedIdentifiers.value }
    newSelected[id] = { ...newSelected[id], action: value || 'mask' }
    selectedIdentifiers.value = newSelected
    emitUpdate()
  }
}

function updateIdentifierScope(id, value) {
  if (selectedIdentifiers.value[id]) {
    // Create a new object to ensure reactivity
    const newSelected = { ...selectedIdentifiers.value }
    newSelected[id] = { ...newSelected[id], scope: value || 'input' }
    selectedIdentifiers.value = newSelected
    emitUpdate()
  }
}

function getFilteredIdentifiersByCategory(categoryKey) {
  const category = filteredPiiCategories.value.find((cat) => cat.key === categoryKey)
  return category?.filteredIdentifiers || []
}

function isAllSelected(category) {
  const identifiers = getFilteredIdentifiersByCategory(category)
  return identifiers.length > 0 && identifiers.every((item) => isSelected(item.name))
}

function isIndeterminate(category) {
  const identifiers = getFilteredIdentifiersByCategory(category)
  const selectedCount = identifiers.filter((item) => isSelected(item.name)).length
  return selectedCount > 0 && selectedCount < identifiers.length
}

function getSelectedCount(category) {
  const identifiers = getFilteredIdentifiersByCategory(category)
  return identifiers.filter((item) => isSelected(item.name)).length
}

function toggleSelectAll(categoryKey, checked) {
  const identifiers = getFilteredIdentifiersByCategory(categoryKey)

  // Create a new object to ensure reactivity
  const newSelected = { ...selectedIdentifiers.value }
  identifiers.forEach((identifier) => {
    if (checked) {
      newSelected[identifier.name] = { action: 'mask', scope: 'input' }
    } else {
      delete newSelected[identifier.name]
    }
  })
  selectedIdentifiers.value = newSelected
  emitUpdate()
}
</script>

<style scoped>
.scope-picker-wrapper {
  width: 100px;
}

.scope-picker-wrapper :deep(.dropdown-trigger-input) {
  width: 100px !important;
  min-width: 100px !important;
}

.scope-picker-wrapper :deep(.ant-input-affix-wrapper) {
  width: 100px !important;
  min-width: 100px !important;
}

.predefined-card :deep(.ant-card-body) {
  padding: 16px !important;
}
</style>
