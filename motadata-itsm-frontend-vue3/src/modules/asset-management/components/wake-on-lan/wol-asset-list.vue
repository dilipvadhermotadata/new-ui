<template>
  <FlotoCrudContainer
    ref="list"
    as-table
    :scrollable="scrollable"
    :module-name="moduleName"
    :fetch-fn="fetchAssetsFn"
    :delete-fn="deleteComputerFn"
    :columns="tableColumns"
    :selectable="selectable"
    v-bind="$attrs"
    @selection-change="$emit('selection-change', $event)"
  >
    <template v-if="searchable" #add-controls="{ refreshList }">
      <MRow class="my-4">
        <MCol :size="12">
          <FlotoSearchBar
            ref="searchBar"
            :allow-keywords="false"
            :allow-save-search="false"
            :persist-criteria="false"
            :module-name="moduleName"
            :addition-search-params="[
              {
                key: generateId(),
                name: tc('mac_address'),
                paramName: 'macAddress',
                inputType: 'multiStringValue',
                valueType: 'string',
                exclusive: true,
                operators: [...operatorMaps.listCaseInsensitive],
                allowedModules: [constants.ASSET_HARDWARE],
              },
            ]"
            @change="applyCriteria($event, refreshList)"
          />
        </MCol>
      </MRow>
    </template>
    <template v-if="allowBulkAction" #bulk-actions="slotData">
      <BulkActions
        v-bind="{ ...$attrs, ...slotData }"
        :module-name="moduleName"
        allow-manual-patch-action
        @delete="handleDelete"
      />
    </template>
    <template #form>
      <span />
    </template>
    <template #name="{ item }">
      <td>
        <ResourceListTitle
          :name="item.name"
          :created-at="0"
          open-in-new-tab
          :link="
            getModuleRoute('asset', 'view', {
              params: { id: item.id, assetType: moduleName },
            })
          "
        />
      </td>
    </template>
    <template #assetTypeId="{ item }">
      <td class="text-clip">
        <FlotoAssetTypePicker :model-value="item.assetTypeId" disabled />
      </td>
    </template>
    <template #ipAddress="{ item }">
      <td class="text-ellipsis">
        {{ item.ipAddress || '---' }}
      </td>
    </template>
    <template #hostName="{ item }">
      <td class="text-ellipsis">
        {{ item.hostName || '---' }}
      </td>
    </template>
    <template #macAddress="{ item }">
      <td class="text-ellipsis">
        {{ item.macAddress || '---' }}
      </td>
    </template>
    <template #subnetMask="{ item }">
      <td class="text-ellipsis">
        {{ item.subnetMask || '---' }}
      </td>
    </template>
    <template #wolStatus="{ item }">
      <td class="text-ellipsis">
        {{ item.wolStatus || '---' }}
      </td>
    </template>
    <template #wolRemark="{ item }">
      <td class="text-ellipsis">
        {{ item.wolRemark || '---' }}
      </td>
    </template>
    <template #lastUpdatedOn="{ item }">
      <td class="text-ellipsis">
        {{ !item.lastUpdatedOn ? '---' : datetime(item.lastUpdatedOn) }}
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
            :message="
              t('confirm_delete_item', {
                item: `${tc('computer')}`,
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
import { ref } from 'vue'
import CloneDeep from 'lodash/cloneDeep'
import Uniq from 'lodash/uniq'
import { generateId } from '@/utils/id'
import { getOperatorMaps } from '@/data/form'
import { transformSearchCriteriasForServer, transformSearchCriteriaForServer } from '@/data/search'
import { useI18n } from '@/composables/useI18n'
import { useModules } from '@/composables/useModules'
import datetime from '@/filters/datetime'
import BulkActions from '@/modules/computer/components/bulk-actions.vue'
import ResourceListTitle from '@/components/resource/resource-list-title.vue'
import { getComputersApi } from '../../api/wake-on-lan-api.js'
import constants from '@/constants'

defineOptions({ name: 'WolAssetList' })

const { t, tc } = useI18n()
const { getModuleRoute } = useModules()

const operatorMaps = getOperatorMaps()

const props = defineProps({
  moduleName: {
    type: String,
    default: 'asset_hardware',
  },
  ids: {
    type: Array,
    default: undefined,
  },
  excludedIds: {
    type: Array,
    default: undefined,
  },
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
  deleteFn: { type: Function, default: undefined },
  allowBulkAction: { type: Boolean, default: false },
  assetTypeIds: { type: Array, default: undefined },
})

const emit = defineEmits(['selection-change', 'delete'])

const list = ref(null)
const actionSticked = ref([])
const searchCriterias = ref(transformSearchCriteriasForServer(props.moduleName, []))

const tableColumns = [
  {
    name: `${tc('id')}`,
    key: 'name',
    minWidth: '150px',
  },
  ...(props.hiddenColumns.indexOf('assetTypeId') === -1
    ? [
        {
          name: `${tc('asset_type')}`,
          key: 'assetTypeId',
          minWidth: '150px',
        },
      ]
    : []),
  ...(props.hiddenColumns.indexOf('ipAddress') === -1
    ? [
        {
          name: `${tc('ip_address')}`,
          key: 'ipAddress',
          minWidth: '150px',
        },
      ]
    : []),
  ...(props.hiddenColumns.indexOf('hostName') === -1
    ? [
        {
          name: `${tc('host_name')}`,
          key: 'hostName',
          minWidth: '150px',
        },
      ]
    : []),
  ...(props.hiddenColumns.indexOf('macAddress') === -1
    ? [
        {
          name: `${tc('mac_address')}`,
          key: 'macAddress',
          minWidth: '150px',
        },
      ]
    : []),
  ...(props.hiddenColumns.indexOf('subnetMask') === -1
    ? [
        {
          name: `${tc('subnet_mask')}`,
          key: 'subnetMask',
          minWidth: '150px',
        },
      ]
    : []),
  ...(props.hiddenColumns.indexOf('wolStatus') === -1
    ? [
        {
          name: `${tc('wol_status')}`,
          key: 'wolStatus',
          minWidth: '150px',
        },
      ]
    : []),
  ...(props.hiddenColumns.indexOf('wolRemark') === -1
    ? [
        {
          name: `${tc('wol_remarks')}`,
          key: 'wolRemark',
          minWidth: '150px',
        },
      ]
    : []),
  ...(props.hiddenColumns.indexOf('lastUpdatedOn') === -1
    ? [
        {
          name: `${tc('last_updated_date')}`,
          key: 'lastUpdatedOn',
          minWidth: '150px',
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
]

const handleDelete = (ids) => {
  emit('delete', ids)
}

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

const fetchAssetsFn = (limit, offset) => {
  const criterias = CloneDeep(searchCriterias.value)
  if (props.excludedIds) {
    const q = transformSearchCriteriaForServer(props.moduleName, {
      operator: { value: 'not_in' },
      paramName: 'id',
      value: props.excludedIds,
      valueType: 'long',
    })
    criterias.quals.push(q)
  }

  if (props.ids) {
    const q = transformSearchCriteriaForServer(props.moduleName, {
      operator: { value: 'in' },
      paramName: 'id',
      value: props.ids,
      valueType: 'long',
    })
    criterias.quals.push(q)
  }

  if (props.assetTypeIds) {
    const q = transformSearchCriteriaForServer(props.moduleName, {
      operator: { value: 'in' },
      paramName: 'assetTypeId',
      value: props.assetTypeIds,
      valueType: 'long',
    })
    criterias.quals.push(q)
  }

  if (props.fetchFn) {
    return props.fetchFn(props.moduleName, criterias, limit, offset)
  } else {
    return getComputersApi(criterias, limit, offset)
  }
}

const refresh = () => {
  list.value.refresh()
}

const stickActionFor = (item) => {
  actionSticked.value = Uniq([...actionSticked.value, item.id])
}

const unStickActionFor = (item) => {
  actionSticked.value = actionSticked.value.filter((id) => id !== item.id)
}

defineExpose({ refresh })
</script>
