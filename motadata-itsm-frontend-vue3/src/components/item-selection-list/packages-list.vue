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
    @selection-change="emit('selection-change', $event)"
  >
    <template v-if="searchable" #add-controls="{ refreshList }">
      <MRow>
        <MCol :size="6">
          <MInput
            v-model="searchTerm"
            class="search-box"
            :placeholder="tc('search')"
            @input="refreshList"
            clearable
            :loading="isSearching"
          >
            <template #prefix>
              <MIcon name="search" />
            </template>
          </MInput>
        </MCol>
      </MRow>
    </template>
    <template v-if="allowBulkAction" #bulk-actions="slotData">
      <BulkActions v-bind="{ ...attrs, ...slotData }" :module-name="moduleName" :mode="mode" />
    </template>
    <template #form>
      <span />
    </template>
    <template #no-data>
      <slot name="no-data">
        <DetailEmptyState
          icon="package"
          :title="t('no_packages_found')"
          :subtitle="searchTerm ? t('no_search_results_subtitle') : t('no_packages_found_subtitle')"
        />
      </slot>
    </template>
    <template #name="{ item }">
      <td class="text-ellipsis">
        <span v-if="idAsPill" class="resource-name-pill">{{ item.name }}</span>
        <!-- TODO: Link to packages edit page -->
        <!-- <FlotoLink
          :to="
            modulesStore.getModuleRoute('packages', 'edit', {
              params: { id: item.id },
              query: {
                disabled: true,
              },
            })
          "
          target="_blank"
        > -->
        <template v-if="!idAsPill">{{ item.name }}</template>
        <!-- </FlotoLink> -->
      </td>
    </template>
    <template #osArchitecture="{ item }">
      <td class="text-ellipsis">
        {{
          item.osArchitecture
            ? (architectureOptionsLocal.find((o) => o.key === item.osArchitecture) || {}).text
            : '---'
        }}
      </td>
    </template>
    <template #fileType="{ item }">
      <td class="text-ellipsis">
        {{
          item.fileType
            ? (packageFileTypeOptionsLocal.find((o) => o.value === item.fileType) || {}).text
            : '---'
        }}
      </td>
    </template>
    <template #configName="{ item }">
      <td class="text-ellipsis">
        {{ getName(item) }}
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
    <template #default="slotData">
      <slot v-bind="slotData"></slot>
    </template>
  </FlotoCrudContainer>
</template>

<script setup>
import { ref, computed, useAttrs, watch } from 'vue'
import { useModulesStore } from '@/state/modulesStore'
import Uniq from 'lodash/uniq'
import { packagesSearchByApi } from '@/modules/packages/packages-api'
import BulkActions from '@/modules/patch/components/bulk-actions.vue'
import { packageFileTypeOptions, userTypeOptions } from '@/modules/packages/helpers/option-map'
import { architectureOptions } from '@/modules/computer/helpers/options-map'
import Constants from '@/constants'
import { useI18n } from '@/composables/useI18n'
import DetailEmptyState from '@/components/detail-empty-state/detail-empty-state.vue'

defineOptions({ name: 'PackagesSelectionList', inheritAttrs: false })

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
      return []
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
  deleteFn: { type: Function, default: undefined },
  type: { type: String, default: undefined },
  allowBulkAction: { type: Boolean, default: false },
  mode: { type: String, default: undefined },
  resource: { type: Object, default: () => {} },
  /** Detail-tab treatment: render the package id as the module's ID pill. */
  idAsPill: { type: Boolean, default: false },
})

// Emits
const emit = defineEmits(['selection-change'])

// Composables
const { t, tc } = useI18n()
const modulesStore = useModulesStore()
const attrs = useAttrs()

// Refs
const list = ref(null)
const actionSticked = ref([])
const searchTerm = ref('')
const isSearching = ref(false)

// Constants
const moduleName = Constants.PACKAGES
const userTypeOptionsLocal = userTypeOptions()
const packageFileTypeOptionsLocal = packageFileTypeOptions()
const architectureOptionsLocal = architectureOptions()

// Computed
const tableColumns = computed(() => [
  { name: `${t('packages_id')}`, key: 'name' },
  { name: `${tc('name')}`, key: 'displayName' },
  ...(props.hiddenColumns.indexOf('osArchitecture') < 0
    ? [
        {
          name: `${tc('architecture')}`,
          key: 'osArchitecture',
        },
      ]
    : []),
  ...(props.hiddenColumns.indexOf('fileType') < 0
    ? [
        {
          name: `${t('packages_type')}`,
          key: 'fileType',
        },
      ]
    : []),
  ...(props.hiddenColumns.indexOf('configName') < 0
    ? [
        {
          name: `${tc('install_as_user')}`,
          key: 'configName',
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
const getName = (item) => {
  const userType = (props.resource.packagesIds.find((f) => f.configId === item.id) || {}).userType

  return item.id ? (userTypeOptionsLocal.find((f) => f.key === userType) || {}).text : '---'
}

const deleteComputerFn = (item) => {
  if (props.deleteFn) {
    return props.deleteFn(item)
  } else {
    return Promise.resolve({})
  }
}

const fetchTicketFn = (limit, offset) => {
  const filters = { displayName: searchTerm.value }
  if (props.excludedIds) {
    filters.excludedIds = props.excludedIds
  }
  if (props.ids) {
    filters.ids = props.ids
  }
  if (props.fetchFn) {
    return props.fetchFn(filters, limit, offset)
  } else {
    return packagesSearchByApi(filters, limit, offset)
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

const clearSearch = () => {
  searchTerm.value = ''
  isSearching.value = false
  refresh()
}

// Expose methods for parent components
defineExpose({ refresh, clearSearch })
</script>
