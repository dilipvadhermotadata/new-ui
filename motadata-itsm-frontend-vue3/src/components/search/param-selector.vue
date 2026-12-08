<template>
  <FlotoScrollDropdown
    :options="availableFilteredSources"
    :show-no-data="false"
    @update:model-value="selectItem"
    @active-item-index-change="selectedIndex = $event"
  >
    <template v-slot:trigger>
      <MInput
        id="main-content"
        ref="searchBox"
        v-model="searchText"
        :max="255"
        :placeholder="searchBarPlaceholder"
        class="search-param-selector"
        @enterKey="enterHandler"
        @keydown="handleKeyDown"
      />
    </template>
    <template v-slot:menu-item="{ item, selectItem: selectItemFromDropdown }">
      <a
        :id="`dropdown-${String(item.key || item.id || item.value || item.text || item.label || item.name)}`"
        href="javascript:;"
        @click="selectItemFromDropdown(item)"
      >
        {{ item.name }}
      </a>
    </template>
  </FlotoScrollDropdown>
</template>

<script setup>
import { ref, computed, watch, defineOptions } from 'vue'
import { searchList } from '@utils/arr'
import { keyEvents } from '@utils/keyevents'

defineOptions({ name: 'ParamSelector' })

// Props
const props = defineProps({
  sources: { type: Array, required: true },
  allowKeywords: { type: Boolean, default: true },
  searchBarPlaceholder: { type: String, required: true },
})

// Emits
const emit = defineEmits(['remove', 'selected', 'advanced-search-param-selected'])

// State
const searchText = ref('')
const selectedIndex = ref()
const filteredSources = ref([])
const searchBox = ref(null)

// Computed
const availableFilteredSources = computed(() =>
  filteredSources.value
    .filter((o) => o.hidden !== true) // Filter out hidden sources
    .map((o) => ({ ...o, disabled: o.hidden }))
)

// Watchers
watch(
  () => props.sources,
  () => updateFilteredSources(),
  { immediate: true }
)
watch(
  () => searchText.value,
  () => updateFilteredSources(),
  { immediate: true }
)

// Methods
function reset() {
  searchText.value = ''
}

function handleKeyDown($event) {
  const searchBoxVm = searchBox.value

  if ($event instanceof KeyboardEvent) {
    const isEmpty = !searchText.value || searchText.value.length === 0
    if (isEmpty) {
      if ($event.key === keyEvents.SPACE) {
        $event.preventDefault()
        searchBoxVm?.$el?.click?.()
      }
      if ($event.key === 'Backspace') {
        emit('remove')
      }
    }
  }
}

function updateFilteredSources() {
  if (!searchText.value) {
    filteredSources.value = props.sources
    return
  }
  const results = searchList(props.sources, searchText.value)
  // Fuse returns array of { item, refIndex, matches? } – normalize to plain items
  filteredSources.value = Array.isArray(results)
    ? results.map((r) => (r && typeof r === 'object' && 'item' in r ? r.item : r))
    : []
}

function enterHandler(e) {
  e.preventDefault()
  e.stopPropagation()
  if (!props.allowKeywords) return
  if (searchText.value && searchText.value.length > 255) {
    return window?.$errorNotification?.({
      message: window?.$t?.('error') || 'Error',
      description: window?.$t?.('search_keyword_validation_message') || 'Invalid keyword',
    })
  }
  if (filteredSources.value.length) {
    selectItem(filteredSources.value[selectedIndex.value])
  } else {
    selectItem({ keyword: searchText.value })
  }
}

function focusOnInput() {
  searchBox.value?.focus?.()
}

function selectItem(sourceKey) {
  if (typeof sourceKey === 'object' && 'keyword' in sourceKey) {
    emit('selected', sourceKey)
    return
  }
  const source = filteredSources.value.find((s) => s.key === sourceKey)
  if (source && source.advancedSearchParam) {
    emit('advanced-search-param-selected', source)
  } else {
    emit('selected', source)
  }
}

// Expose methods to parent via template ref
defineExpose({
  focusOnInput,
  reset,
})
</script>

<style lang="less">
.search-param-selector,
.search-param-selector > input {
  padding: 0;
  background-color: var(--page-background-color);
  border: none !important;

  &:focus {
    outline: none !important;
    box-shadow: none !important;
  }
}
</style>
