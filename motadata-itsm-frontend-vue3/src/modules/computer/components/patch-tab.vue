<template>
  <div class="flex flex-col flex-1">
    <div class="mb-3 flex flex-wrap items-center gap-3">
      <AutomationFilterPicker
        class="m-0"
        :model-value="selectedCategory"
        :options="categoryOptions"
        :all-label="t('all')"
        @change="selectedCategory = $event"
      />
      <CustomTabs v-model="currentTab" :tabs="tabs" bare />
    </div>
    <!-- Keyed on tab and category so a change refetches with the new scope
         rather than reusing the previous list's page. -->
    <PatchSelectionList
      :key="`${currentTab}-${selectedCategory}`"
      :mode="currentTab"
      :searchable="true"
      :fetch-fn="getPatchList"
      :selectable="isInstalledTab"
      :allow-bulk-action="isInstalledTab"
      :computer-id="resourceId"
      :empty-subtitle="emptySubtitle"
      class="px-4"
    />
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { buildRelationalQualificationStructure } from '@/data/qualification'
import { patchCategoryOptions } from '@/modules/patch/helpers/options-map'
import PatchSelectionList from '@components/item-selection-list/patch-list.vue'
import AutomationFilterPicker from '@components/automation-filter-picker.vue'
import CustomTabs from '@/components/custom-tabs/custom-tabs.vue'
import { searchPatchBasedOnComputerApi } from '@modules/patch/patch-api'

defineOptions({ name: 'PatchTab' })

const props = defineProps({
  resource: { type: Object, default: () => ({}) },
  resourceId: { type: Number, required: true },
})

const { t, tc } = useI18n()

const MODES = ['missing', 'installed', 'ignored']

const currentTab = ref('missing')
const selectedCategory = ref('all')
const tabCounts = ref({ missing: 0, installed: 0, ignored: 0 })

const categoryOptions = computed(() => [
  { key: 'all', value: 'all', text: t('all') },
  ...patchCategoryOptions().map((o) => ({ ...o, text: tc(o.key) })),
])

const tabs = computed(() =>
  MODES.map((mode) => ({ key: mode, label: tc(mode), count: tabCounts.value[mode] }))
)

const emptySubtitle = computed(() => t(`no_${currentTab.value}_patches_subtitle`))

const isInstalledTab = computed(() => {
  if ((props.resource || {}).platform !== 'mac' && currentTab.value !== 'installed') {
    return true
  }
  return false
})

function categoryQual() {
  if (!selectedCategory.value || selectedCategory.value === 'all') return []
  return [
    buildRelationalQualificationStructure('category', 'in', [selectedCategory.value], 'enum', 'db'),
  ]
}

function getPatchList(filters, criterias, limit, offset) {
  const searchQuals = (criterias || {}).quals || []
  const categoryQuals = categoryQual()
  const quals = [...searchQuals, ...categoryQuals]
  const scoped = quals.length ? { ...(criterias || {}), quals } : criterias
  const mode = currentTab.value
  return searchPatchBasedOnComputerApi(
    props.resourceId,
    mode,
    filters,
    scoped,
    limit,
    offset,
    '-releaseDate'
  ).then((data) => {
    // Only count an un-narrowed list — a filtered total would shrink the badge
    // to the filter instead of the tab's real count.
    if (!searchQuals.length && !categoryQuals.length) {
      tabCounts.value = { ...tabCounts.value, [mode]: data.total || 0 }
    }
    return data
  })
}
</script>
