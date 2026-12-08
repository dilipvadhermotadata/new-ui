<template>
  <FlotoCrudContainer
    ref="listRef"
    as-table
    :scrollable="scrollable"
    :show-no-data="showNoData"
    :module-name="moduleName"
    :fetch-fn="fetchOsApplicationFn"
    :delete-fn="deleteComputerFn"
    :columns="tableColumns"
    :selectable="selectable"
    v-bind="$attrs"
    @selection-change="$emit('selection-change', $event)"
  >
    <template v-if="searchable" v-slot:add-controls="{ refreshList }">
      <MRow class="my-4">
        <MCol>
          <MInput
            v-model="searchTerm"
            class="search-box"
            :placeholder="t('search_by_name')"
            @update:model-value="refreshList"
          >
            <template v-slot:prefix>
              <MIcon name="search" />
            </template>
          </MInput>
        </MCol>
      </MRow>
    </template>

    <template v-slot:form> <span /> </template>

    <template v-slot:servicePack="{ item }">
      <td class="text-ellipsis">{{ item.servicePack ? item.servicePack : '---' }}</td>
    </template>
    <template v-slot:productType="{ item }">
      <td class="text-ellipsis">{{ tc(item.productType) }}</td>
    </template>

    <template v-slot:actions="{ item, remove }">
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
            :message="t('confirm_delete_item', { item: `${tc('os_application')}` })"
            @confirm="remove"
          />
        </slot>
      </td>
    </template>

    <template v-slot="slotData">
      <slot v-bind="slotData"></slot>
    </template>
  </FlotoCrudContainer>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
import { searchOsApplicationApi } from '@modules/patch/patch-api'
import Uniq from 'lodash/uniq'
import CloneDeep from 'lodash/cloneDeep'

defineOptions({ name: 'OsApplicationList' })

const props = defineProps({
  fetchFn: { type: Function, default: undefined },
  deleteFn: { type: Function, default: undefined },
  hasActions: { type: Boolean, default: false },
  searchable: { type: Boolean, default: false },
  scrollable: { type: Boolean, default: false },
  selectable: { type: Boolean, default: false },
  showNoData: { type: Boolean, default: false },
  platformName: { type: String, default: 'windows' },
  hiddenColumns: { type: Array, default: () => ['vendorName'] },
  hoverableActions: { type: Boolean, default: false },
  excludedIds: { type: Array, default: undefined },
  ids: { type: Array, default: undefined },
  manualPatch: { type: Boolean, default: false },
})

const emit = defineEmits(['selection-change'])

const { t, tc } = useI18n()

const moduleName = Constants.OSAPPLICATION
const listRef = ref(null)
const searchTerm = ref('')
const actionSticked = ref([])
const searchCriterias = ref({ quals: [] })

const tableColumns = computed(() => {
  const cols = [
    { name: `${tc('name')}`, key: 'name' },
    { name: `${tc('type')}`, key: 'productType' },
  ]
  if ((props.hiddenColumns || []).indexOf('vendorName') < 0) {
    cols.push({ name: `${tc('vendor')}`, key: 'vendorName' })
  }
  if (props.hasActions) {
    cols.push({ name: `${tc('action', 2)}`, key: 'actions', width: '120px' })
  }
  return cols
})

function deleteComputerFn(item) {
  if (props.deleteFn) return props.deleteFn(item)
  return Promise.resolve({})
}

function fetchOsApplicationFn(limit, offset) {
  const criterias = CloneDeep(searchCriterias.value)
  const filters = {}
  if (props.excludedIds) {
    filters.excludedIds = props.excludedIds
  }
  if (props.ids) {
    filters.ids = props.ids
  }
  filters.platform = props.platformName
  filters.name = searchTerm.value
  if (props.manualPatch) {
    filters.productType = 'os'
  }
  const additionalParams = props.manualPatch ? { onlyAgentOs: true } : {}
  if (props.fetchFn) {
    return props.fetchFn(filters, criterias, limit, offset, undefined, additionalParams)
  } else {
    return searchOsApplicationApi(filters, criterias, limit, offset, undefined, additionalParams)
  }
}

function refresh() {
  listRef.value?.refresh()
}

function stickActionFor(item) {
  actionSticked.value = Uniq([...(actionSticked.value || []), item.id])
}

function unStickActionFor(item) {
  actionSticked.value = (actionSticked.value || []).filter((id) => id !== item.id)
}

defineExpose({ refresh })
</script>
