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
    @selection-change="emit('selection-change', $event)"
  >
    <template #form>
      <span />
    </template>
    <template #name="{ item }">
      <td>
        <ResourceListTitle
          :name="item.name"
          external-link
          internal-link
          :link="
            !item.archived
              ? modules.getModuleRoute('software-license', 'view', {
                  params: { id: item.id },
                })
              : undefined
          "
        />
      </td>
    </template>
    <template #displayName="{ item }">
      <td class="text-ellipsis">{{ item.displayName }}</td>
    </template>
    <template #productId="{ item }">
      <td class="text-ellipsis">{{ productName(item) }}</td>
    </template>
    <template #licenceTypeId="{ item }">
      <td class="text-ellipsis">
        <SoftwareLicenseTypePicker :model-value="item.licenceTypeId" disabled />
      </td>
    </template>
    <template #expiryDate="{ item }">
      <td class="text-ellipsis">
        <span v-if="item.expiryDate">
          {{ datetime(item.expiryDate, undefined, false) }}
        </span>
        <span v-else>---</span>
      </td>
    </template>
    <template #actions="{ item }">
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
        />
      </td>
    </template>
    <template #default="slotData">
      <slot v-bind="slotData"></slot>
    </template>
  </FlotoCrudContainer>
</template>

<script setup>
import { ref, computed } from 'vue'
import Uniq from 'lodash/uniq'
import { transformSearchCriteriaForServer } from '@/data/search'
import { searchByQualApi } from '@/modules/software-license/software-license-api'
import ResourceListTitle from '@/components/resource/resource-list-title.vue'
import { getProductCatalogsApi } from '@/modules/asset-management/api/product-catalog-api'
import SoftwareLicenseTypePicker from '@/components/data-picker/software-license-type-picker.vue'
import { buildRelationalQualificationStructure } from '@/data/qualification'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
import { useModules } from '@/composables/useModules'
import datetime from '@/filters/datetime'

defineOptions({
  name: 'SoftwareLicenseList',
})

const props = defineProps({
  moduleName: {
    type: String,
    default() {
      return 'software-license'
    },
  },
  fetchFn: { type: Function, default: undefined },
  hasActions: { type: Boolean, default: false },
  searchable: { type: Boolean, default: false },
  scrollable: { type: Boolean, default: false },
  selectable: { type: Boolean, default: false },
  softwareAssetId: { type: Number, default: undefined },
  hiddenColumns: {
    type: Array,
    default() {
      return ['renewalDate']
    },
  },
  excludeItemsById: {
    type: Array,
    default() {
      return []
    },
  },
  hoverableActions: { type: Boolean, default: false },
})

const emit = defineEmits(['selection-change'])

const { t, tc } = useI18n()
const modules = useModules()

const list = ref(null)
const actionSticked = ref([])
const productList = ref([])
const currentSelectedSearch = ref(null)

const tableColumns = computed(() => [
  { name: `${tc('id')}`, key: 'name', maxWidth: '150px' },
  { name: `${tc('name')}`, key: 'displayName', width: '20%' },
  { name: `${tc('product')}`, key: 'productId' },
  { name: `${tc('license_type')}`, key: 'licenceTypeId' },
  {
    name: `${t('purchase_count')}`,
    key: 'purchaseCount',
  },
  {
    name: `${t('allocation_count')}`,
    key: 'allocationCount',
  },
  {
    name: `${t('installation_count')}`,
    key: 'totalInstallation',
  },
  {
    name: `${t('expiry_date')}`,
    key: 'expiryDate',
  },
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

const fetchTicketFn = (limit, offset) => {
  var criterias = { quals: [] }
  if (props.excludeItemsById.length) {
    const q = transformSearchCriteriaForServer(props.moduleName, {
      operator: { value: 'not_in' },
      paramName: 'id',
      value: props.excludeItemsById,
      valueType: 'long',
    })
    criterias.quals.push(q)
  }
  if (props.softwareAssetId) {
    const q2 = buildRelationalQualificationStructure(
      'softwareAssetIds',
      'any_member_or_all_members_exist',
      Array.isArray(props.softwareAssetId) ? props.softwareAssetId : [props.softwareAssetId],
      'listLong',
      'db'
    )
    criterias.quals.push(q2)
    criterias = {
      ...criterias,
      type: 'BatchQualificationRest',
    }
  }
  if (props.fetchFn) {
    return props.fetchFn(criterias, limit, offset).then((response) => {
      const productIds = response.items.map((i) => i.productId)
      if (productIds.length) {
        getProducts(productIds)
      }
      return response
    })
  } else {
    return searchByQualApi(criterias, limit, offset).then((response) => {
      const productIds = response.items.map((i) => i.productId)
      if (productIds.length) {
        getProducts(productIds)
      }
      return response
    })
  }
}

const getProducts = (ids) => {
  getProductCatalogsApi({ ids }).then((data) => {
    productList.value = data.items
  })
}

const productName = (item) => {
  if (item.productId) {
    const product = productList.value.find((v) => v.id === item.productId)
    return product ? `${product.name} ${product.displayName}` : '---'
  }
  return '---'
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

defineExpose({
  refresh,
})
</script>
