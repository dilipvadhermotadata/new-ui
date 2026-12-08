<template>
  <FlotoCrudContainer
    ref="list"
    as-table
    :scrollable="searchable || scrollable"
    :module-name="moduleName"
    :immediate="!searchable"
    :fetch-fn="fetchTicketFn"
    :columns="tableColumns"
    :selectable="selectable"
    v-bind="$attrs"
    :use-padding="false"
    @selection-change="$emit('selection-change', $event)"
  >
    <template v-if="searchable" v-slot:add-controls="{ refreshList }">
      <MRow class="items-center">
        <MCol>
          <h5 class="font-normal inline-block mb-0">
            {{ tc(moduleName, 2) }}
          </h5>
          <FlotoSearchSelector
            :value="currentSelectedSearch"
            exclude-archived-spam-qual
            :allow-pin="false"
            :persist-search="false"
            :module-name="moduleName"
            @change="currentSelectedSearch = $event"
          />
        </MCol>
      </MRow>
      <MRow class="my-4">
        <MCol
          :class="{
            invisible: ((currentSelectedSearch || {}).systemName || '').indexOf('archive') >= 0,
          }"
        >
          <FlotoSearchBar
            v-model="searchCriteria"
            :default-value="currentSelectedSearch ? currentSelectedSearch.qualifications : []"
            :should-notify-on-default-change="true"
            :allow-save-search="false"
            :persist-criteria="false"
            :module-name="moduleName"
            @change="refreshList"
          />
        </MCol>
      </MRow>
    </template>
    <template v-slot:form>
      <span />
    </template>
    <template v-slot:displayName="{ item }">
      <td>
        <ResourceListTitle
          :name="item.name"
          :subject="item.displayName"
          :user-id="item.createdBy"
          :created-at="item.createdAt"
          open-in-new-tab
          :link="
            getModuleRoute('contract', 'view', {
              params: { id: item.id },
            })
          "
          v-bind="$attrs"
        />
      </td>
    </template>
    <template v-slot:contractTypeId="{ item }">
      <td class="text-ellipsis">
        <ContractTypePicker v-model="item.contractTypeId" disabled />
      </td>
    </template>
    <template v-slot:contractStatus="{ item }">
      <td class="text-ellipsis">
        <ContractStatusPicker v-model="item.contractStatus" disabled />
      </td>
    </template>
    <template v-slot:contractNumber="{ item }">
      <td class="text-ellipsis">
        {{ item.contractNumber || '---' }}
      </td>
    </template>
    <template v-slot:activationStartTime="{ item }">
      <td class="text-ellipsis">
        <span v-if="item.activationStartTime">
          {{ datetime(item.activationStartTime, undefined, false) }}
        </span>
        <span v-else>---</span>
      </td>
    </template>
    <template v-slot:activationEndTime="{ item }">
      <td class="text-ellipsis">
        <span v-if="item.activationEndTime">
          {{ datetime(item.activationEndTime, undefined, false) }}
        </span>
        <span v-else>---</span>
      </td>
    </template>
    <template v-if="hiddenColumns.indexOf('renewalDate') < 0" v-slot:renewalDate="{ item }">
      <td class="text-ellipsis">
        <span v-if="item.renewalDate">
          {{ datetime(item.renewalDate, undefined, false) }}
        </span>
        <span v-else>---</span>
      </td>
    </template>
    <template v-if="hiddenColumns.indexOf('vendorId') < 0" v-slot:vendorId="{ item }">
      <td class="text-ellipsis">
        {{ vendorName(item) }}
      </td>
    </template>
    <template v-slot:actions="{ item }">
      <td
        :class="{
          'sticky-action': actionSticked.includes(item.id),
          'hover-action-container': hoverableActions,
        }"
      >
        <slot
          name="action"
          :item="item"
          :stick-action="() => stickActionFor(item)"
          :unstick-action="() => unStickActionFor(item)"
        />
      </td>
    </template>
    <!-- Opt-in: a detail tab passes a title and gets the illustrated empty state
         every other V2 tab shows; the relation pickers keep the inline default. -->
    <template v-if="emptyTitle" #no-data>
      <DetailEmptyState :icon="emptyIcon" :title="emptyTitle" :subtitle="emptySubtitle" />
    </template>
    <template v-slot="slotData">
      <slot v-bind="slotData"></slot>
    </template>
  </FlotoCrudContainer>
</template>

<script setup>
import { ref, computed, defineProps, defineEmits, defineExpose, onMounted, watch } from 'vue'
import cloneDeep from 'lodash/cloneDeep'
import uniq from 'lodash/uniq'
import { transformSearchCriteriasForServer, transformSearchCriteriaForServer } from '@/data/search'
import ContractTypePicker from '@/components/data-picker/contract-type-picker.vue'
import ResourceListTitle from '@/components/resource/resource-list-title.vue'
import DetailEmptyState from '@/components/detail-empty-state/detail-empty-state.vue'
import ContractStatusPicker from '@/components/data-picker/contract-status-picker.vue'
import { searchContractsApi } from '@/modules/contracts/contracts-api'
import { getVendorCatalogsApi } from '@/modules/asset-management/api/vendor-catalog-api'
import { useI18n } from '@/composables/useI18n'
import constants from '@/constants'
import { useModulesStore } from '@/state/modulesStore'
import datetime from '@/filters/datetime'
import { usePageMethods } from '@/state/page'

const props = defineProps({
  moduleName: {
    type: String,
    default: () => constants.CONTRACT,
  },
  fetchFn: { type: Function, default: undefined },
  hasActions: { type: Boolean, default: false },
  searchable: { type: Boolean, default: false },
  scrollable: { type: Boolean, default: false },
  selectable: { type: Boolean, default: false },
  hiddenColumns: {
    type: Array,
    default: () => ['renewalDate'],
  },
  excludeItemsById: {
    type: Array,
    default: () => [],
  },
  hoverableActions: { type: Boolean, default: false },
  emptyIcon: { type: String, default: 'handshake' },
  emptyTitle: { type: String, default: undefined },
  emptySubtitle: { type: String, default: undefined },
})

const emit = defineEmits(['selection-change'])

const pageMethods = usePageMethods()

const list = ref(null)
const searchCriteria = ref(transformSearchCriteriasForServer(props.moduleName, []))
const actionSticked = ref([])
const vendorList = ref([])
const currentSelectedSearch = ref(null)

const { tc, t } = useI18n()
const { getModuleRoute } = useModulesStore()

const tableColumns = computed(() => [
  {
    name: `${t('name')}`,
    key: 'displayName',
    widthClass: 'xl:w-6/12 lg:w-5/12 md:w-4/12',
  },
  {
    name: `${t('contract_type')}`,
    key: 'contractTypeId',
    minWidth: '120px',
  },
  {
    name: `${tc('status')}`,
    key: 'contractStatus',
    minWidth: '160px',
  },
  {
    name: `${t('contract_number')}`,
    key: 'contractNumber',
    minWidth: '180px',
  },
  {
    name: `${t('contract_start_date')}`,
    key: 'activationStartTime',
    minWidth: '160px',
  },
  {
    name: `${t('contract_end_date')}`,
    key: 'activationEndTime',
  },
  ...(props.hiddenColumns.indexOf('renewalDate') < 0
    ? [
        {
          name: `${t('renewal_date')}`,
          key: 'renewalDate',
        },
      ]
    : []),
  ...(props.hiddenColumns.indexOf('vendorId') < 0
    ? [
        {
          name: `${tc('vendor')}`,
          key: 'vendorId',
        },
      ]
    : []),
  ...(props.hasActions
    ? [
        {
          name: tc('action', 2),
          key: 'actions',
          width: '80px',
        },
      ]
    : []),
])

const fetchTicketFn = async (limit, offset) => {
  const criterias = cloneDeep(searchCriteria.value)
  if (props.excludeItemsById.length) {
    const q = transformSearchCriteriaForServer(props.moduleName, {
      operator: { value: 'not_in' },
      paramName: 'id',
      value: props.excludeItemsById,
      valueType: 'long',
    })
    criterias.quals.push(q)
  }
  const response = props.fetchFn
    ? await props.fetchFn(props.moduleName, criterias, limit, offset)
    : await searchContractsApi(props.moduleName, criterias, limit, offset)
  const vendorIds = response.items.map((i) => i.vendorId)
  if (vendorIds.length) {
    await getVendors(vendorIds)
  }
  return response
}

const getVendors = async (ids) => {
  const data = await getVendorCatalogsApi({ ids })
  vendorList.value = data.items
}

const vendorName = (item) => {
  if (item.vendorId) {
    const vendor = vendorList.value.find((v) => v.id === item.vendorId)
    return vendor ? `${vendor.name}: ${vendor.displayName}` : '---'
  }
  return '---'
}

const refresh = () => {
  list.value?.refresh()
}

const stickActionFor = (item) => {
  actionSticked.value = uniq([...actionSticked.value, item.id])
}

const unStickActionFor = (item) => {
  actionSticked.value = actionSticked.value.filter((id) => id !== item.id)
}

onMounted(() => {
  pageMethods.fetchPage(props.moduleName)
})

// Watch for search selector changes and trigger refresh
watch(currentSelectedSearch, (newValue, oldValue) => {
  // Only trigger refresh if searchable is enabled and the value actually changed
  if (props.searchable && newValue !== oldValue) {
    refresh()
  }
})

defineExpose({
  refresh,
})
</script>
