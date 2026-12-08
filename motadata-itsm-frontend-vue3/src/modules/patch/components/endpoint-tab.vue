<template>
  <div class="flex flex-col flex-1">
    <div class="flex items-center gap-2 mb-3">
      <AutomationFilterPicker
        class="m-0"
        :model-value="selectedRemoteOfficeId"
        :search-fn="searchRemoteOfficeOptions"
        :transform-options-fn="transformRemoteOfficeOptions"
        searchable
        immediate-search
        :all-label="t('all')"
        @change="handleRemoteOfficeChange"
      />
      <!-- Missing/Installed/Ignored pill switcher — reference prototype uses
           horizontal pill buttons with a count badge, not Ant's vertical
           left-rail tabs. -->
      <CustomTabs v-model="currentTab" :tabs="tabs" bare />
    </div>

    <FlotoComputerList
      :key="`${renderCount}`"
      :mode="currentTab"
      :searchable="true"
      :fetch-fn="getComputerList"
      :show-no-data="true"
      :patch-ids="[resourceId]"
      :resource-id="resourceId"
      selectable
      allow-bulk-action
      :has-actions="allowActions"
      :hidden-columns="['patchEnabled']"
      :allow-manual-patch-action="resource.source === 'manual'"
      :remote-office-id="selectedRemoteOfficeId"
      card-view
      view-mode-storage-key="patch-endpoint-tab-view-mode"
      :empty-subtitle="emptySubtitle"
      @delete="handleBulkDelete"
    >
      <template v-slot:add-controls="{ items }">
        <MissingComputerDrawer
          :submit-fn="handleSubmit"
          :fetch-fn="createFetchMissingComputers(items)"
          @refresh="handleRefresh"
        />
      </template>
      <template v-slot:action="{ item }">
        <FlotoDeleteBtn
          only-icon
          :message="t('confirm_delete_item', { item: tc('computer') })"
          @confirm="handleDelete(item)"
        />
      </template>
    </FlotoComputerList>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useRoute } from 'vue-router'
import MissingComputerDrawer from '@components/item-selection-list/missing-computer-drawer.vue'
import { searchComputerBasedOnPatchApi, searchComputerApi } from '@/modules/computer/computer-api'
import { createComputerApi, manualpatchDeleteApi } from '@/modules/patch/patch-api'
import { getRemoteOfficesApi } from '@modules/patch-management/api/remote-office-api.js'
import Constants from '@constants'
import CustomTabs from '@/components/custom-tabs/custom-tabs.vue'
import AutomationFilterPicker from '@components/automation-filter-picker.vue'

defineOptions({ name: 'ComputerTab' })

// Props
const props = defineProps({
  resourceId: { type: Number, required: true },
  resource: { type: Object, default: undefined },
})

// Emits
const emit = defineEmits(['refresh'])

// Composables
const { t, tc } = useI18n()
const route = useRoute()

// State
const currentTab = ref('missing')
const renderCount = ref(1)
const selectedRemoteOfficeId = ref(undefined)

// Populated from each fetch's returned total (see getComputerList) — there's
// no dedicated missing/installed/ignored-count endpoint here, so the counts
// track whichever tab has actually been loaded rather than being fetched up
// front.
const tabCounts = ref({ missing: 0, installed: 0, ignored: 0 })

// Computed
const tabs = computed(() => [
  { label: tc('missing'), key: 'missing', count: tabCounts.value.missing },
  { label: tc('installed'), key: 'installed', count: tabCounts.value.installed },
  { label: tc('ignored'), key: 'ignored', count: tabCounts.value.ignored },
])

const EMPTY_SUBTITLE_KEY = {
  missing: 'no_missing_endpoints_subtitle',
  installed: 'no_installed_endpoints_subtitle',
  ignored: 'no_ignored_endpoints_subtitle',
}
const emptySubtitle = computed(() => t(EMPTY_SUBTITLE_KEY[currentTab.value]))

const allowActions = computed(() => {
  if (route.meta.moduleName === Constants.PATCH && props.resource.source === 'patch_scanning') {
    return false
  }
  return true
})

// Watchers
watch(
  currentTab,
  () => {
    renderCount.value++
  },
  { immediate: true }
)

// Methods
const handleRefresh = () => {
  emit('refresh', ['endpoint'])
}

const handleRemoteOfficeChange = (remoteOfficeId) => {
  selectedRemoteOfficeId.value = remoteOfficeId
  renderCount.value++
}

const searchRemoteOfficeOptions = (name) => {
  return getRemoteOfficesApi({ name }).then((data) => ({
    items: [{ id: undefined, name: t('all') }, ...data.items],
  }))
}

const transformRemoteOfficeOptions = ({ items }) => {
  return items.map((m) => ({ text: m.name, key: m.id }))
}

const getComputerList = (filters, criterias, limit, offset) => {
  const mode = currentTab.value
  return searchComputerBasedOnPatchApi(
    props.resourceId,
    mode,
    filters,
    criterias,
    limit,
    offset
  ).then((data) => {
    // Only trust this total for the tab's own count when it wasn't narrowed
    // by a user search (offset 0, no criteria quals) — otherwise a filtered
    // result would shrink the pill's badge to match the search instead of
    // the tab's real total.
    if (!offset && !(criterias?.quals || []).length && !filters?.remoteOfficeId) {
      tabCounts.value = { ...tabCounts.value, [mode]: data.total || 0 }
    }
    return data
  })
}

const handleFetchComputers = (filters, criterias, limit, offset, items) => {
  const searchFilter = filters
  searchFilter.excludedIds = (items || {}).map((i) => i.id)
  return searchComputerApi(searchFilter, criterias, limit, offset)
}

const createFetchMissingComputers = (items) => (filters, criterias, limit, offset) =>
  handleFetchComputers(filters, criterias, limit, offset, items)

const handleSubmit = (data) => {
  return createComputerApi(props.resourceId, data)
}

const handleBulkDelete = (ids) => {
  return manualpatchDeleteApi(props.resourceId, ids).then(() => emit('refresh', ['endpoint']))
}

const handleDelete = (item) => {
  return manualpatchDeleteApi(props.resourceId, [item.id]).then(() => emit('refresh', ['endpoint']))
}
</script>
