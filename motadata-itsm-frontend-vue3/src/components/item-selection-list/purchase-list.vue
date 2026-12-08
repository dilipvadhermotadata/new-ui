<template>
  <FlotoCrudContainer
    ref="listRef"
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
            :value="searchCriteria"
            :default-value="currentSelectedSearch ? currentSelectedSearch.qualifications : []"
            :should-notify-on-default-change="true"
            :allow-save-search="false"
            :persist-criteria="false"
            :module-name="moduleName"
            @change="applyCriteria($event, refreshList)"
          />
        </MCol>
      </MRow>
    </template>
    <template v-slot:form>
      <span />
    </template>
    <template v-slot:subject="{ item }">
      <td>
        <ResourceListTitle
          :name="item.name"
          :subject="item.displayName"
          :user-id="item.requesterId"
          :created-at="item.createdAt"
          open-in-new-tab
          :link="
            getModuleRoute('purchase', 'view', {
              params: { id: item.id },
            })
          "
          v-bind="$attrs"
        />
      </td>
    </template>
    <template v-slot:status="{ item }">
      <td>
        <FlotoStatusPicker
          :module-name="moduleName"
          placeholder="---"
          :model-value="item.statusId"
          disabled
        />
      </td>
    </template>
    <template v-slot:vendorId="{ item }">
      <td class="text-ellipsis">
        {{ vendorName(item) }}
      </td>
    </template>
    <template v-slot:requiredByTime="{ item }">
      <td class="text-ellipsis">
        {{ datetime(item.requiredByTime, undefined, false) }}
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
    <template v-slot="slotData">
      <slot v-bind="slotData"></slot>
    </template>
  </FlotoCrudContainer>
</template>

<script setup>
import { ref, computed, reactive, onMounted } from 'vue'
import CloneDeep from 'lodash/cloneDeep'
import Uniq from 'lodash/uniq'
import { transformSearchCriteriasForServer, transformSearchCriteriaForServer } from '@/data/search'
import { searchPurchasesApi } from '@/modules/purchase/purchase-api'
import ResourceListTitle from '@/components/resource/resource-list-title.vue'
import { getVendorCatalogsApi } from '@/modules/asset-management/api/vendor-catalog-api'
import { useModulesStore } from '@/state/modulesStore'
import datetime from '@/filters/datetime'
import { useI18n } from '@/composables/useI18n'
import { useItemSelectionList } from '@/composables/useItemSelectionList'

const { t, tc } = useI18n()
const { getModuleRoute } = useModulesStore()
const { initModule } = useItemSelectionList()

// Define props
const props = defineProps({
  moduleName: {
    type: String,
    default: 'purchase',
  },
  fetchFn: {
    type: Function,
    default: undefined,
  },
  hasActions: {
    type: Boolean,
    default: false,
  },
  searchable: {
    type: Boolean,
    default: false,
  },
  scrollable: {
    type: Boolean,
    default: false,
  },
  selectable: {
    type: Boolean,
    default: false,
  },
  hiddenColumns: {
    type: Array,
    default: () => [],
  },
  excludeItemsById: {
    type: Array,
    default: () => [],
  },
  hoverableActions: {
    type: Boolean,
    default: false,
  },
})

// Define emits
const emit = defineEmits(['selection-change'])

// Reactive state
const listRef = ref(null)
const searchCriteria = ref(transformSearchCriteriasForServer(props.moduleName, []))
const actionSticked = ref([])
const vendorList = ref([])
const currentSelectedSearch = ref(null)

// Computed table columns
const tableColumns = computed(() => [
  {
    name: `${tc('name')}`,
    key: 'subject',
    widthClass: 'xl:w-6/12 lg:w-5/12 md:w-4/12',
  },
  {
    name: `${t('order_number')}`,
    key: 'orderNumber',
  },
  { name: `${tc('status')}`, key: 'status', width: '160px' },
  { name: `${tc('vendor')}`, key: 'vendorId' },
  { name: `${tc('required_by')}`, key: 'requiredByTime' },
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

// Methods
const applyCriteria = (criteria, refreshList) => {
  searchCriteria.value = criteria
  refreshList()
}

const fetchTicketFn = async (limit, offset) => {
  // Avoid initial empty API call until a search is selected in searchable mode
  if (props.searchable && !currentSelectedSearch.value) {
    return Promise.resolve({ items: [], total: 0 })
  }
  const criterias = CloneDeep(searchCriteria.value)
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
    : await searchPurchasesApi(criterias, limit, offset)

  const vendorIds = response.items.map((i) => i.vendorId)
  if (vendorIds.length) {
    await getVendors(vendorIds)
  }
  return response
}

const getVendors = async (ids) => {
  const { items } = await getVendorCatalogsApi({ ids })
  vendorList.value = items
}

const vendorName = (item) => {
  if (item.vendorId) {
    const vendor = vendorList.value.find((v) => v.id === item.vendorId)
    return vendor ? `${vendor.name}: ${vendor.displayName}` : '---'
  }
  return '---'
}

const refresh = () => {
  listRef.value?.refresh()
}

defineExpose({ refresh })

const stickActionFor = (item) => {
  actionSticked.value = Uniq([...actionSticked.value, item.id])
}

const unStickActionFor = (item) => {
  actionSticked.value = actionSticked.value.filter((id) => id !== item.id)
}

onMounted(() => {
  initModule(props.moduleName)
})
</script>
