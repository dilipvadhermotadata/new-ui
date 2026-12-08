<template>
  <MRow :gutter="0">
    <MCol class="flex">
      <!-- Collapsed to an icon until clicked, as the reference does — the input
           only earns its width once the user asks to search. -->
      <MTooltip v-if="isV2 && !searchOpen">
        <template #trigger>
          <MButton
            variant="default"
            :shadow="false"
            class="sort-button !flex justify-center items-center rounded"
            :aria-label="t('search')"
            @click="openSearch"
          >
            <MIcon name="lucide-search" size="md" />
          </MButton>
        </template>
        {{ t('search') }}
      </MTooltip>
      <MInput
        v-else
        id="search-box"
        ref="searchInputRef"
        v-model="searchTerm"
        class="search-box mx-1 rounded"
        :class="{ 'flex-1 is-expandable': isV2 }"
        :placeholder="t('search')"
        @enterKey="handleChange({ keyword: searchTerm })"
      >
        <template v-slot:suffix>
          <MIcon
            v-if="isV2"
            name="lucide-x"
            class="search-close cursor-pointer"
            :aria-label="t('close')"
            @click="closeSearch"
          />
          <MIcon v-else name="lucide-search" />
        </template>
      </MInput>
      <MButton
        variant="default"
        :shadow="false"
        class="sort-button !flex justify-center items-center rounded ml-1"
        :aria-label="
          modelValue.sortBy === 'createdTime' ? t('sort_from_bottom') : t('sort_from_top')
        "
        @click="
          handleChange({
            sortBy: modelValue.sortBy === 'createdTime' ? '-createdTime' : 'createdTime',
          })
        "
      >
        <!-- One glyph for both directions, as the reference does — the current
             direction is carried by the label above rather than the icon. -->
        <MIcon name="lucide-arrow-up-down" size="md" />
      </MButton>
      <FieldFilterDropdown
        class="ml-1"
        :options="statusFilterOptions"
        :model-value="modelValue.statusFilter || 'all'"
        placement="bottomRight"
        @change="handleChange({ statusFilter: $event.key })"
      />
    </MCol>
  </MRow>
</template>

<script setup>
import { ref, computed, nextTick, inject } from 'vue'
import { useI18n } from '@/composables/useI18n'
import FieldFilterDropdown from '@/components/sidebar-v2/field-filter-dropdown.vue'

defineOptions({ name: 'TaskSearchBox' })

const { t } = useI18n()

const props = defineProps({
  modelValue: { type: Object, required: true },
})

const emit = defineEmits(['update:modelValue'])

// `all` is the shared dropdown's unfiltered key; the container turns the other
// two into a statusId qualification for the server.
const statusFilterOptions = computed(() => [
  { key: 'all', text: t('all_tasks') },
  { key: 'unresolved', text: t('unresolved_tasks') },
  { key: 'closed', text: t('closed_tasks') },
])

// Provided by detail-v2.vue. Elsewhere (my-tasks, project, service-catalog, the
// support portal) the box stays permanently expanded, as it is today.
const isV2 = inject('ticketDetailV2', false)

// Starts from the restored keyword so the box matches the list after Edit -> back.
const searchTerm = ref(props.modelValue.keyword || '')
const searchOpen = ref(!isV2 || !!searchTerm.value)
const searchInputRef = ref(null)

const handleChange = (change) => {
  const updatedFilters = {
    ...props.modelValue,
    ...change,
  }
  emit('update:modelValue', updatedFilters)
}

const openSearch = async () => {
  searchOpen.value = true
  await nextTick()
  const el = searchInputRef.value?.$el ?? searchInputRef.value
  const input = el?.tagName === 'INPUT' ? el : el?.querySelector?.('input')
  input?.focus()
}

// Only re-queries when a keyword was actually applied — closing an untouched
// box shouldn't cost a list refresh.
const closeSearch = () => {
  searchOpen.value = false
  searchTerm.value = ''
  if (props.modelValue.keyword) {
    handleChange({ keyword: '' })
  }
}
</script>

<style scoped>
/* The reference's expanded box is `flex-1` — it claims the row up to Add Task.
   general.less caps every .search-box at @search-width, which would leave it
   stranded mid-row, so the cap is lifted for the V2 surface only. */
.search-box.is-expandable {
  max-width: none;
}

.search-close:hover {
  color: var(--detail-text, var(--page-text-color));
}
</style>
