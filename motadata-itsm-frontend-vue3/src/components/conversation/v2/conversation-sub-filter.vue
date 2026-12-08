<template>
  <!-- Compact is a ruled strip inside a drawer: the negative margin cancels the
       drawer body's 12px inset so the rule meets both walls, like the title's
       above it. -->
  <div
    class="cv2-subfilter"
    :class="compact ? '-mx-3 border-b border-[var(--detail-border)] px-3 pt-0.5 pb-3!' : ''"
  >
    <!-- Audience segmented control — a thread scoped to a single conversation
         type (the approval comment drawer) has nothing to segment, and a record
         with no requester (purchase) nothing to split by. -->
    <div v-if="!compact && audience" class="cv2-seg flex shrink-0 gap-2 whitespace-nowrap">
      <!-- Every utility carries `!`: MButton's transparent variant and the
           global `.ant-btn` rules set background / colour / height / padding /
           font-size with !important of their own. An important utility still
           wins — for important declarations the cascade inverts layer order, so
           Tailwind's `utilities` layer outranks the unlayered .less bundle. -->
      <MButton
        v-for="tab in SUB_TABS"
        :key="tab.value"
        variant="transparent"
        :shadow="false"
        class="cv2-seg-btn h-auto! min-w-0! rounded-[4px]! border-0! px-3! py-1.5! text-[length:var(--text-base)]! leading-[1.4]! font-medium!"
        :class="
          subTab === tab.value
            ? 'bg-[var(--detail-segment-active-bg)]! text-[var(--page-text-color)]!'
            : 'bg-transparent! text-[var(--detail-text-secondary)]! hover:bg-[var(--page-background-color)]! hover:text-[var(--page-text-color)]!'
        "
        @click="emit('update:subTab', tab.value)"
      >
        {{ tab.label }}
      </MButton>
    </div>

    <!-- Tools: search · filter · sort -->
    <!-- ml-auto: with no segment on the left, space-between alone would park
         the tools at the start of the row. -->
    <div class="flex items-center gap-2" :class="{ 'flex-1': compact, 'ml-auto': !audience }">
      <!-- Collapsed to an icon until clicked, same as the task search box — the
           button is replaced by the input rather than sitting beside it. -->
      <MInput
        v-if="searchOpen"
        ref="searchInputRef"
        v-model="keyword"
        class="cv2-search-input"
        :class="{ 'cv2-search-input--flex': compact }"
        :placeholder="searchPlaceholder"
        @keyup.enter="applyKeyword"
        @keyup.esc="closeSearch"
      >
        <template v-slot:prefix>
          <MIcon name="lucide-search" size="sm" />
        </template>
        <template v-slot:suffix>
          <MIcon
            name="lucide-x"
            class="cv2-search-close cursor-pointer"
            :aria-label="t('close')"
            @click="closeSearch"
          />
        </template>
      </MInput>

      <MTooltip v-else>
        <template #trigger>
          <MButton
            :shape="compact ? 'default' : 'circle'"
            variant="neutral-lighter"
            :shadow="false"
            class="cv2-tool-btn"
            :class="compactToolBtnClass"
            :aria-label="t('search')"
            @click="openSearch"
          >
            <MIcon name="lucide-search" size="md" />
          </MButton>
        </template>
        {{ t('search') }}
      </MTooltip>

      <FieldFilterDropdown
        v-if="!compact"
        :options="typeFilterOptions"
        :model-value="activeType || 'all'"
        placement="bottomRight"
        @change="selectType"
      />

      <MTooltip>
        <template #trigger>
          <MButton
            :shape="compact ? 'default' : 'circle'"
            variant="neutral-lighter"
            :shadow="false"
            class="cv2-tool-btn"
            :class="compactToolBtnClass"
            @click="emit('toggle-sort')"
          >
            <MIcon name="lucide-arrow-up-down" size="md" />
          </MButton>
        </template>
        {{ sortDesc ? t('sort_from_bottom') : t('sort_from_top') }}
      </MTooltip>

      <!-- Thread size, right-aligned — the drawer has no tab badge above it to
           carry the count the way the Work tab does. -->
      <span
        v-if="compact && count !== null"
        class="ml-auto shrink-0 text-[length:var(--text-sm)] whitespace-nowrap text-[var(--page-text-color)]"
      >
        {{ tc('count_comments', count, { count }) }}
      </span>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, nextTick } from 'vue'
import { useI18n } from '@/composables/useI18n'
import FieldFilterDropdown from '@/components/sidebar-v2/field-filter-dropdown.vue'

defineOptions({ name: 'ConversationSubFilter' })

const props = defineProps({
  subTab: { type: String, default: 'all' },
  typeOptions: { type: Array, default: () => [] },
  activeType: { type: String, default: null },
  sortDesc: { type: Boolean, default: false },
  // Single-type thread (approval comment drawer): no audience tabs, no type
  // filter, and the search box opens across the freed width.
  compact: { type: Boolean, default: false },
  count: { type: Number, default: null },
  /** Off hides the technician/requester audience tabs (search, filter, sort stay). */
  audience: { type: Boolean, default: true },
})

const emit = defineEmits(['update:subTab', 'search', 'type-change', 'toggle-sort'])

const { t, tc } = useI18n()

const searchPlaceholder = computed(() =>
  props.compact
    ? `${t('search_entity', { entity: tc('comment', 2).toLowerCase() })}...`
    : t('search')
)

// Square 32px tools for the drawer strip; the Work tab keeps its circles.
// `!` throughout because .ant-btn's own rules (notably inline-block) win otherwise.
const compactToolBtnClass = computed(() =>
  props.compact
    ? 'flex! h-8! w-8! min-w-0! items-center! justify-center! rounded-[4px]! border! border-[var(--detail-border)]! bg-transparent! p-0! leading-none! hover:bg-[var(--page-background-color)]!'
    : ''
)

const SUB_TABS = computed(() => [
  { value: 'all', label: t('all_activities') },
  { value: 'technician', label: tc('technician') },
  { value: 'requester', label: tc('requester') },
])

const searchOpen = ref(false)
const keyword = ref('')
const searchInputRef = ref(null)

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
  if (keyword.value) {
    keyword.value = ''
    emit('search', '')
  }
}
const applyKeyword = () => emit('search', keyword.value)

// The shared dropdown spells "no filter" as the `all` key; the thread store
// spells it as a null type.
const typeFilterOptions = computed(() => [
  { key: 'all', text: t('all') },
  ...props.typeOptions.map((opt) => ({
    key: opt.type,
    text: opt.filterName || opt.name,
    icon: opt.icon,
  })),
])
const selectType = ({ key }) => emit('type-change', key === 'all' ? null : key)
</script>

<style scoped>
.cv2-subfilter {
  display: flex;
  align-items: center;
  gap: 8px;
  justify-content: space-between;
  padding-bottom: 8px;
  background: var(--page-background-color);
}

/* .cv2-seg-btn is styled by the important utilities in the template; the class
   stays as a selector hook. */

/* general.less caps every input at @search-width; the prototype's box runs
   wider, up to the filter/sort buttons. */
.cv2-search-input {
  width: 280px;
  max-width: none;
}

/* Compact has no tabs beside it, so the box takes the whole row up to sort. */
.cv2-search-input--flex {
  width: auto;
  flex: 1;
}

.cv2-search-close:hover {
  color: var(--detail-text, var(--page-text-color));
}
</style>
