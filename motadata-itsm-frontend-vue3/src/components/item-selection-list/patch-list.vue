<template>
  <FlotoCrudContainer
    ref="list"
    as-table
    :scrollable="scrollable"
    :module-name="moduleName"
    :fetch-fn="fetchTicketFn"
    :delete-fn="deleteComputerFn"
    :columns="tableColumns"
    :selectable="selectable"
    v-bind="attrs"
    class="-mx-4"
    @selection-change="emit('selection-change', $event)"
  >
    <template v-if="searchable" #add-controls="{ refreshList }">
      <MRow class="mb-2" :gutter="8" type="flex" align="middle">
        <MCol class="flex-1 min-w-0">
          <FlotoSearchBar
            ref="searchBar"
            :allow-keywords="false"
            :allow-save-search="false"
            :persist-criteria="false"
            :module-name="moduleName"
            @change="applyCriteria($event, refreshList)"
          />
        </MCol>
        <MCol v-if="importFilterType" class="flex-none!">
          <ImportFilter
            :model-value="importFilter"
            :type="importFilterType"
            :apply-fn="applyImportFilter"
          />
        </MCol>
      </MRow>
    </template>
    <template v-if="allowBulkAction" #bulk-actions="slotData">
      <BulkActions v-bind="{ ...attrs, ...slotData }" :module-name="moduleName" :mode="mode" />
    </template>
    <template #form>
      <span />
    </template>
    <template #name="{ item }">
      <td class="text-ellipsis">
        <ResourceListTitle
          :name="item.name"
          open-in-new-tab
          :link="
            modulesStore.getModuleRoute('patch', 'view', {
              params: { id: item.id },
            })
          "
          v-bind="attrs"
        />
      </td>
    </template>
    <template #displayName="{ item }">
      <td class="text-ellipsis">
        <span v-if="item.displayName" :title="item.displayName"> {{ item.displayName }}</span>
        <span v-else>---</span>
      </td>
    </template>
    <template #category="{ item }">
      <td class="text-ellipsis">
        <PatchCategoryPicker
          disabled
          :as-input="false"
          :model-value="item.category"
          placeholder="---"
        />
      </td>
    </template>
    <template #severity="{ item }">
      <td class="text-ellipsis">
        <PatchSeverityPicker
          disabled
          :as-input="false"
          :model-value="item.severity"
          placeholder="---"
        />
      </td>
    </template>
    <template #approvalStatus="{ item }">
      <td class="text-ellipsis">
        <PatchApprovalStatusPicker
          disabled
          :as-input="false"
          :model-value="item.approvalStatus"
          placeholder="---"
        />
      </td>
    </template>
    <template #downloadStatus="{ item }">
      <td class="text-ellipsis">
        <PatchDownloadStatusPicker
          disabled
          :as-input="false"
          :model-value="item.downloadStatus"
          placeholder="---"
        />
      </td>
    </template>
    <template #testStatus="{ item }">
      <td class="text-ellipsis">
        <PatchTestStatusPicker
          disabled
          :as-input="false"
          :model-value="item.testStatus"
          placeholder="---"
        />
      </td>
    </template>
    <template #releaseDate="{ item }">
      <td class="text-ellipsis">
        <span v-if="item.releaseDate" :title="datetime(item.releaseDate)">
          {{ datetime(item.releaseDate) }}
        </span>
        <span v-else>---</span>
      </td>
    </template>
    <template #kbId="{ item }">
      <td class="text-ellipsis">
        {{ item.kbId || '---' }}
      </td>
    </template>
    <template #downloadSize="{ item }">
      <td class="text-ellipsis">
        {{ bytes(item.downloadSize, undefined, true) }}
      </td>
    </template>
    <template #uuid="{ item }">
      <td class="text-ellipsis">
        <span v-if="item.uuid" :title="item.uuid"> {{ item.uuid }}</span>
        <span v-else>---</span>
      </td>
    </template>
    <template #osApplication="{ item }">
      <td class="text-ellipsis">
        <span v-if="item.osApplication" :title="item.osApplication"> {{ item.osApplication }}</span>
        <span v-else>---</span>
      </td>
    </template>
    <template #actions="{ item, remove }">
      <td
        :class="{
          'sticky-action': actionSticked.indexOf(item.id) >= 0,
          'hover-action-container': hoverableActions,
        }"
      >
        <slot
          name="action"
          :item="item"
          :stick-action="() => stickActionFor(item)"
          :unstick-action="() => unStickActionFor(item)"
        >
          <FlotoDeleteBtn
            only-icon
            size="lg"
            :message="
              t('confirm_delete_item', {
                item: `${tc('patch')}`,
              })
            "
            @confirm="remove"
          />
        </slot>
      </td>
    </template>
    <!-- Same illustrated empty state as every other detail tab, rather than
         the crud container's generic inline "No Data Found". -->
    <template #no-data>
      <slot name="no-data">
        <DetailEmptyState :icon="emptyIcon" :title="emptyTitleText" :subtitle="emptySubtitle" />
      </slot>
    </template>
    <template #default="slotData">
      <slot v-bind="slotData"></slot>
    </template>
  </FlotoCrudContainer>
</template>

<script setup>
import { ref, computed, useAttrs } from 'vue'
import { useModulesStore } from '@/state/modulesStore'
import CloneDeep from 'lodash/cloneDeep'
import Uniq from 'lodash/uniq'
import ResourceListTitle from '@/components/resource/resource-list-title.vue'
import ImportFilter from '@/components/import-filter/import-filter.vue'
import { useImportFilter } from '@/components/import-filter/useImportFilter'
import { searchPatchApi } from '@/modules/patch/patch-api'
import PatchCategoryPicker from '@/components/data-picker/patch-category-picker.vue'
import PatchSeverityPicker from '@/components/data-picker/patch-severity-picker.vue'
import PatchApprovalStatusPicker from '@/components/data-picker/patch-approval-status-picker.vue'
import PatchDownloadStatusPicker from '@/components/data-picker/patch-download-status-picker.vue'
import PatchTestStatusPicker from '@/components/data-picker/patch-test-status-picker.vue'
import BulkActions from '@/modules/patch/components/bulk-actions.vue'
import Constants from '@/constants'
import { useI18n } from '@/composables/useI18n'
import datetime from '@/filters/datetime'
import bytes from '@/filters/bytes'
import DetailEmptyState from '@/components/detail-empty-state/detail-empty-state.vue'

defineOptions({ name: 'PatchSelectionList', inheritAttrs: false })

// Props
const props = defineProps({
  fetchFn: { type: Function, default: undefined },
  hasActions: { type: Boolean, default: false },
  searchable: { type: Boolean, default: false },
  scrollable: { type: Boolean, default: false },
  selectable: { type: Boolean, default: false },
  hiddenColumns: {
    type: Array,
    default() {
      return ['testStatus', 'downloadStatus']
    },
  },
  hoverableActions: { type: Boolean, default: false },
  excludedIds: {
    type: Array,
    default: undefined,
  },
  ids: {
    type: Array,
    default: undefined,
  },
  patchActionType: {
    type: String,
    default: undefined,
  },
  emptyIcon: { type: String, default: 'cube' },
  emptyTitle: { type: String, default: undefined },
  emptySubtitle: { type: String, default: undefined },
  deleteFn: { type: Function, default: undefined },
  type: { type: String, default: undefined },
  allowBulkAction: { type: Boolean, default: false },
  mode: { type: String, default: undefined },
  importFilterType: { type: String, default: undefined },
})

// Emits
const emit = defineEmits(['selection-change'])

// Composables
const { t, tc } = useI18n()
const emptyTitleText = computed(() => props.emptyTitle || t('no_patches_found'))
const modulesStore = useModulesStore()
const attrs = useAttrs()

// Refs
const list = ref(null)
const actionSticked = ref([])
const currentSelectedSearch = ref(null)
const searchCriterias = ref({})
const { importFilter, applyImportFilter, trackFetch, withFilter } = useImportFilter(() => refresh())

// Constants
const moduleName = Constants.PATCH

// Computed
const tableColumns = computed(() => [
  { name: `${t('id')}`, key: 'name' },
  { name: `${tc('name')}`, key: 'displayName' },
  { name: `${t('patch_category')}`, key: 'category' },
  { name: `${tc('severity')}`, key: 'severity' },
  {
    name: `${t('approval_status')}`,
    key: 'approvalStatus',
  },
  {
    name: `${tc('application')}`,
    key: 'osApplication',
  },
  {
    name: `${tc('release_date')}`,
    key: 'releaseDate',
  },
  {
    name: `${tc('kb_number')}`,
    key: 'kbId',
  },
  {
    name: `${t('download_size')}`,
    key: 'downloadSize',
  },
  ...(props.hiddenColumns.indexOf('downloadStatus') < 0
    ? [
        {
          name: `${t('download_status')}`,
          key: 'downloadStatus',
        },
      ]
    : []),
  ...(props.hiddenColumns.indexOf('testStatus') < 0
    ? [
        {
          name: `${t('test_status')}`,
          key: 'testStatus',
        },
      ]
    : []),
  ...(props.hiddenColumns.indexOf('uuid') < 0
    ? [
        {
          name: `${tc('uuid')}`,
          key: 'uuid',
        },
      ]
    : []),
  ...(props.hasActions
    ? [
        {
          name: `${tc('action', 2)}`,
          key: 'actions',
          width: '120px',
        },
      ]
    : []),
])

// Methods
const deleteComputerFn = (item) => {
  if (props.deleteFn) {
    return props.deleteFn(item)
  } else {
    return Promise.resolve({})
  }
}

const applyCriteria = (searchCriteria, refreshList) => {
  searchCriterias.value = searchCriteria
  refreshList()
}

const fetchTicketFn = (limit, offset) => trackFetch(fetchPatches(limit, offset))

const fetchPatches = (limit, offset) => {
  const criterias = withFilter(CloneDeep(searchCriterias.value))
  let filters = {}
  if (props.excludedIds) {
    filters.excludedIds = props.excludedIds
  }
  if (props.ids) {
    filters.ids = props.ids
  }
  if (props.patchActionType) {
    filters.patchActionType = props.patchActionType
  }
  if (props.fetchFn) {
    return props.fetchFn(filters, criterias, limit, offset)
  } else {
    return searchPatchApi(filters, criterias, limit, offset)
  }
}

const refresh = () => {
  list.value && list.value.refresh()
}

const stickActionFor = (item) => {
  actionSticked.value = Uniq([...actionSticked.value, item.id])
}

const unStickActionFor = (item) => {
  actionSticked.value = actionSticked.value.filter((id) => id !== item.id)
}

// Expose methods for parent components
defineExpose({ refresh })
</script>
