<template>
  <div class="inline-block search-selector">
    <FlotoScrollDropdown
      ref="dropdown"
      :disabled="showDeleteConfirmModalFor > 0"
      :options="options"
      :model-value="selectedSearch?.key || selectedSearch?.id || undefined"
      trigger="click"
      @update:model-value="handleChange"
      @show="handleDropdownShow"
      @hide="handleDropdownHide"
      @update:open="handleDropdownShow"
    >
      <template v-slot:trigger="{ toggle }">
        <div
          ref="trigger"
          role="button"
          tabindex="0"
          class="inline-flex items-center cursor-pointer"
          :class="triggerClass || 'ml-4 mx-3 text-neutral'"
          @click="toggle"
          @keydown="handleKeyDown"
        >
          <MIcon v-if="iconName" :name="iconName" class="mr-1" size="md" />
          {{ (selectedSearch || {}).name }}
          <MIcon name="chevron-down" class="ml-1" size="small" />
        </div>
      </template>
      <template v-slot:before-menu>
        <div class="my-2 px-2">
          <MInput ref="searchBox" v-model="searchQuery" auto-focus :placeholder="t('search')" />
        </div>
      </template>
      <template v-slot:menu-item="{ item, selectItem }">
        <div class="flex justify-between" style="min-width: 18rem; position: relative">
          <a href="javascript:;" class="item-link flex-1" @click.stop="selectItem(item)">
            {{ item.name }}
          </a>
          <div
            class="action-links flex-none ml-4 flex items-center"
            style="position: relative; z-index: 10"
          >
            <span
              v-if="item.id !== pinnedSearch && allowPin"
              href="javascript:;"
              class="text-neutral mr-2 hover:text-neutral cursor-pointer"
              :class="item.id === pinnedSearch ? 'text-primary' : 'text-neutral hover:text-primary'"
              @click.stop.prevent="() => handlePinSearch(item)"
            >
              <MIcon name="thumbtack" size="m" />
            </span>
            <span
              v-if="item.canDelete && item.id !== pinnedSearch && allowPin"
              class="text-secondary-red hover:text-secondary-red cursor-pointer"
              @click.stop="showDeleteConfirmModalFor = item.id"
            >
              <MIcon name="trash-alt" />
            </span>
          </div>
        </div>
      </template>
    </FlotoScrollDropdown>
    <FlotoConfirmModal
      :open="showDeleteConfirmModalFor > 0"
      @cancel="showDeleteConfirmModalFor = 0"
      @confirm="
        handleRemoveSearch(showDeleteConfirmModalFor).then(() => (showDeleteConfirmModalFor = 0))
      "
    >
      <template v-slot:icon>
        <MIcon name="search" size="2x" class="text-secondary-red" />
      </template>
      <template v-slot:message>
        {{ t('confirm_remove_qualification') }}
      </template>
    </FlotoConfirmModal>
  </div>
</template>

<script setup>
import { ref, computed, watch, nextTick, onMounted } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { searchList } from '@utils/arr'
import { usePageComputed, usePageMethods } from '@state/page/helpers'
import { usePreferenceComputed, usePreferenceMethods } from '@state/preference/helpers'
import { keyEvents } from '@utils/keyevents'

defineOptions({
  name: 'FlotoSearchSelector',
  inheritAttrs: false,
})

// Props
const props = defineProps({
  moduleName: { type: String, required: true },
  excludeArchivedSpamQual: { type: Boolean, default: false },
  value: { type: Object, default: undefined },
  allowPin: { type: Boolean, default: true },
  persistSearch: { type: Boolean, default: true },
  availableSearches: { type: Array, default: () => [] },
  filterFn: { type: Function, default: undefined },
  // Optional class for the dropdown trigger. When omitted, keeps the default
  // plain-text look; pass e.g. 'dropdown-button' to render it as a bordered
  // dropdown control (used by the users list page).
  triggerClass: { type: [String, Array, Object], default: undefined },
  // Optional leading MIcon name shown before the selected-search label.
  iconName: { type: String, default: undefined },
})

// Emits
const emit = defineEmits(['change'])

// Composables
const { t } = useI18n()
const pageComputed = usePageComputed()
const pageMethods = usePageMethods()
const preferenceComputed = usePreferenceComputed()
const preferenceMethods = usePreferenceMethods()

// Template refs
const dropdown = ref(null)
const trigger = ref(null)
const searchBox = ref(null)

// Reactive data
const showDeleteConfirmModalFor = ref(0)
const searchQuery = ref('')

// Normalize module key to match page helpers (remove underscores)
// const moduleKey = computed(() => (props.moduleName || '').replace(/_/g, ''))
const moduleKey = computed(() => props.moduleName || '')
// Prevent duplicate initial emissions
const hasEmittedInitial = ref(false)

// Multiple watchers below react to the same store change (selectedSearch computed,
// deep store watcher, options watcher, loading watcher, onMounted), each emitting
// 'change'. Parent list pages wire @change → refreshList, so duplicate emits cause
// duplicate list-API calls (e.g. 3x api/patch/search/byqual on patch listing mount).
// Track the last emitted search id and skip emits for the same selection.
const lastEmittedSearchId = ref(null)
const safeEmitChange = (search) => {
  if (!search) return
  const id = search.id ?? search.key ?? null
  if (id != null && id === lastEmittedSearchId.value) return
  lastEmittedSearchId.value = id
  emit('change', search)
}

// Computed properties - matching Vue 2 exactly
const pinnedSearch = computed(() => {
  const getter = preferenceComputed.defaultSearchId
  if (typeof getter === 'function') {
    return getter(props.moduleName)
  }
  if (getter && typeof getter.value === 'function') {
    return getter.value(props.moduleName)
  }
  return getter?.value?.[props.moduleName] ?? getter?.[props.moduleName]
})

const options = computed(() => {
  // First try to get searches from the page store
  const searchesGetter = pageComputed[`${moduleKey.value}Searches`]
  let list = []

  // Get the list from the store or use availableSearches prop
  if (typeof searchesGetter === 'function') {
    list = searchesGetter() || []
  } else if (Array.isArray(searchesGetter)) {
    list = searchesGetter
  }

  // Fallback to availableSearches if no store data
  if (!list || list.length === 0) {
    list = props.availableSearches || []
  }

  if (props.excludeArchivedSpamQual && list.length > 0) {
    list = list.filter(
      (qual) =>
        ((qual || {}).systemName || '').indexOf('archive') === -1 &&
        ((qual || {}).systemName || '').indexOf('spam') === -1 &&
        ((qual || {}).systemName || '') !== 'requests watched by me'
    )
  }

  if (props.filterFn) {
    list = list.filter(props.filterFn)
  }

  // Ensure each item has a key property for proper selection
  const formattedList = list.map((item) => ({
    ...item,
    key: item.key || item.id, // Ensure key property exists
  }))

  if (!searchQuery.value) {
    return formattedList
  }

  return searchList(formattedList, searchQuery.value)
})

const selectedSearch = computed(() => {
  const selectedGetter = pageComputed[`${moduleKey.value}SelectedSearch`]
  const currentSearch =
    props.value || (typeof selectedGetter === 'function' ? selectedGetter() : selectedGetter)
  const optionsList = options.value || []

  if (
    (Array.isArray(optionsList) && optionsList.find((o) => o.id === currentSearch?.id)) ||
    searchQuery.value
  ) {
    // Ensure the currentSearch has the same key structure as options
    const matchedOption = optionsList.find((o) => o.id === currentSearch?.id)
    if (matchedOption) {
      return {
        ...currentSearch,
        key: matchedOption.key, // Use the key from the formatted option
      }
    }
    return currentSearch
  }

  const firstOption = optionsList[0] || {}
  return firstOption
})

// Watchers - matching Vue 2 exactly
watch(
  () => props.availableSearches,
  (newValue) => {
    if (newValue && newValue.length > 0) {
      safeEmitChange(newValue[0])
    }
  }
)

watch(selectedSearch, (newValue, prevValue) => {
  if ((newValue || {}).id !== (prevValue || {}).id && !searchQuery.value) {
    safeEmitChange(newValue)
  }
})

// Watch for store changes to ensure UI updates
watch(
  () => {
    const selectedGetter = pageComputed[`${moduleKey.value}SelectedSearch`]
    return typeof selectedGetter === 'function' ? selectedGetter() : selectedGetter
  },
  (newValue) => {
    if (newValue && !searchQuery.value) {
      safeEmitChange(newValue)
    }
  },
  { deep: true }
)

// Emit initial change once when loading finishes
const loadingGetter = computed(() => pageComputed[`${moduleKey.value}Loading`])
watch(
  () => (typeof loadingGetter.value === 'function' ? loadingGetter.value() : undefined),
  (isLoading) => {
    if (isLoading === false && hasEmittedInitial.value === false) {
      hasEmittedInitial.value = true
      nextTick(() => safeEmitChange(selectedSearch.value))
    }
  }
)

// Also emit once when options appear (covers cases without a loading getter)
watch(options, (list) => {
  if ((list || []).length > 0 && hasEmittedInitial.value === false) {
    hasEmittedInitial.value = true
    nextTick(() => safeEmitChange(selectedSearch.value))
  }
})

// Methods - matching Vue 2 exactly
const handleKeyDown = ($event) => {
  if ($event instanceof KeyboardEvent && $event.key === keyEvents.SPACE) {
    $event.preventDefault()
    $event.stopPropagation()
    trigger.value?.click()
  }
}

const handleDropdownShow = () => {
  searchQuery.value = ''
}

const handleDropdownHide = () => {
  searchQuery.value = ''
}

const handleRemoveSearch = async (itemId) => {
  if (pageMethods[`${moduleKey.value}RemoveSearch`]) {
    const shouldHide = selectedSearch.value?.id === itemId
    await pageMethods[`${moduleKey.value}RemoveSearch`](itemId)

    if (shouldHide) {
      dropdown.value?.hide()
    }
  }
}

const handleChange = (itemId) => {
  const item = options.value.find((o) => o.id === itemId || o.key === itemId)

  if (pageMethods[`${moduleKey.value}SelectSearch`] && props.persistSearch) {
    pageMethods[`${moduleKey.value}SelectSearch`](item)
    searchQuery.value = ''
  } else {
    nextTick(() => {
      safeEmitChange(item)
    })
  }
}

const handlePinSearch = async (item) => {
  if (!props.moduleName) return

  // If already pinned, unpin it (set to null), otherwise pin it
  const newPinnedId = item.id === pinnedSearch.value ? null : item.id
  try {
    await preferenceMethods.updateModulePreference({
      moduleName: props.moduleName,
      defaultSearchId: newPinnedId,
    })

    // After successfully updating preference, actively select the pinned search
    // so that callers receive updated filters immediately
    if (newPinnedId) {
      handleChange(item.id)
    }
  } finally {
    dropdown.value?.hide()
  }
}

// Lifecycle - matching Vue 2 exactly
onMounted(() => {
  const loadingGetter = pageComputed[`${props.moduleName}Loading`]
  const loadingValue = typeof loadingGetter === 'function' ? loadingGetter() : loadingGetter

  if (loadingValue) {
    watch(
      () => (typeof loadingGetter === 'function' ? loadingGetter() : loadingGetter),
      (newValue) => {
        if (newValue === false) {
          nextTick(() => {
            safeEmitChange(selectedSearch.value)
          })
        }
      }
    )
  } else {
    safeEmitChange(selectedSearch.value)
  }

  // No-selection fallback only — pageStore.fetch() already applies the pinned search, and
  // re-selecting here would clear the searchCriterias the user applied before navigating.
  const opts = options.value || []
  const storeSelectedGetter = pageComputed[`${moduleKey.value}SelectedSearch`]
  const storeSelected =
    typeof storeSelectedGetter === 'function' ? storeSelectedGetter() : storeSelectedGetter
  const currentSelection = props.value || storeSelected
  const currentSelectionId = currentSelection?.id
  const hasValidSelection =
    currentSelectionId != null && opts.some((o) => o.id === currentSelectionId)
  if (opts.length && !hasValidSelection) {
    handleChange((opts[0] || {}).id || (opts[0] || {}).key)
  }
})
</script>

<style lang="less" scoped>
.action-links {
  width: 2rem;
}

.search-selector {
  font-size: var(--font-size-sm);
  font-weight: 400;
}
</style>
