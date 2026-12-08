<template>
  <FlotoDropdownPicker
    ref="dropdownRef"
    :options="options || filterOptions"
    :model-value="modelValue"
    :search-fn="searchFn"
    :transform-options-fn="transformOptionsFn"
    :searchable="searchable"
    :immediate-search="immediateSearch"
    :multiple="multiple"
    :show-checkbox="multiple"
    :allow-clear="!multiple"
    class="mx-2"
    @update:modelValue="handleFilterChange"
  >
    <template #trigger="{ toggle, currentItem }">
      <MButton
        id="all-btn"
        ref="buttonRef"
        variant="neutral-lighter"
        :shadow="false"
        tabindex="0"
        role="button"
        class="pr-0"
        @click="toggle"
        @keydown="handleKeyDown"
      >
        <span class="!flex !items-center gap-1">
          {{ triggerText(currentItem) }}
          <MIcon name="filter" size="lg" />
        </span>
      </MButton>
    </template>
    <template v-if="multiple" #after-menu>
      <MDivider class="!my-1" />
      <div class="flex justify-between items-center px-2 pb-1">
        <MButton variant="link" @click="handleFilterChange([])">
          {{ t('clear_all') }}
        </MButton>
        <MButton variant="primary" @click="handleDone">
          {{ t('done') }}
        </MButton>
      </div>
    </template>
  </FlotoDropdownPicker>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { keyEvents } from '@/utils/keyevents'

defineOptions({ name: 'AutomationFilterPicker' })

const props = defineProps({
  modelValue: { type: [String, Number, Array], default: 'all' },
  // Overrides the default all/enabled/disabled list — pass a static options
  // array, or use searchFn below for an API-backed list (e.g. remote office).
  options: { type: Array, default: undefined },
  searchFn: { type: Function, default: undefined },
  transformOptionsFn: { type: Function, default: undefined },
  searchable: { type: Boolean, default: false },
  immediateSearch: { type: Boolean, default: false },
  allLabel: { type: String, default: undefined },
  // Multi-select mode (checkbox list + Clear all/Done footer) for filters
  // like deployment status where more than one value can be active at once.
  multiple: { type: Boolean, default: false },
})

const emit = defineEmits(['change', 'done'])

const { t, tc } = useI18n()

const buttonRef = ref(null)
const dropdownRef = ref(null)

const filterOptions = [
  { text: t('all'), key: null },
  { text: tc('enabled'), key: 'enabled' },
  { text: tc('disabled'), key: 'disabled' },
]

function triggerText(currentItem) {
  if (props.multiple) {
    const selected = props.modelValue || []
    if (!selected.length) return props.allLabel || t('all')
    const list = props.options || filterOptions
    const firstText = (list.find((o) => o.key === selected[0]) || {}).text || ''
    return selected.length > 1 ? `${firstText} +${selected.length - 1}` : firstText
  }
  if (props.options || props.searchFn) {
    return currentItem ? currentItem.text : props.allLabel || t('all')
  }
  return props.modelValue ? t(props.modelValue) : t('all')
}

function handleKeyDown($event) {
  if ($event instanceof KeyboardEvent) {
    if ($event.key === keyEvents.SPACE) {
      $event.preventDefault()
      if (buttonRef.value) {
        buttonRef.value.click()
      }
    }
  }
}

function handleFilterChange(change) {
  emit('change', change)
}

function handleDone() {
  dropdownRef.value && dropdownRef.value.hide && dropdownRef.value.hide()
  emit('done')
}
</script>
