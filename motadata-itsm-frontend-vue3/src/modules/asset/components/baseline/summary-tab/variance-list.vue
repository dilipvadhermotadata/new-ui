<template>
  <div class="variance">
    <div class="variance-head flex flex-wrap items-center justify-between gap-2 mb-3">
      <h3 class="variance-title detail-section-title">
        {{ tc('variance') }}
      </h3>
      <MButton
        variant="link"
        :shadow="false"
        class="variance-history-link"
        @click="emit('navigate-tab', 'history', { historyType: 'variance_history' })"
      >
        <MIcon name="lucide-history" size="sm" class="mr-1" />
        {{ tc('view_variance_history') }}
      </MButton>
    </div>
    <FlotoCrudContainer
      ref="listRef"
      as-table
      prepend-new-item
      :scrollable="false"
      :fetch-fn="getSummaryVariances"
      :columns="tableColumns"
      :disabled="disabled"
      selectable
    >
      <template v-if="!disabled" v-slot:bulk-actions="slotData">
        <BulkActions
          v-bind="slotData"
          :resource="resource"
          :resource-id="resourceId"
          :variance="variance"
          @refresh="refresh"
        />
      </template>
      <!-- Same empty state as every other detail tab, rather than the crud
           container's generic inline "No Data Found". -->
      <template #no-data>
        <DetailEmptyState
          icon="baseline"
          :title="tc('no_variances_found')"
          :subtitle="tc('no_variances_found_subtitle')"
        />
      </template>
      <template v-slot:createdTime="{ item }">
        <td class="text-ellipsis">
          <span v-if="item.createdTime">{{ formatDateTime(item.createdTime) }}</span>
          <span v-else>---</span>
        </td>
      </template>
      <template v-slot:componentModel="{ item }">
        <td class="text-ellipsis">
          {{ item.componentModel ? tc(item.componentModel) : '---' }}
          {{ item.componentName ? `(${item.componentName})` : '' }}
        </td>
      </template>
      <template v-slot:fieldName="{ item }">
        <td class="text-ellipsis">
          {{ (availableColumns.find((c) => c.key === item.fieldName) || {}).text }}
        </td>
      </template>
      <template v-slot:fromValue="{ item }">
        <td class="text-ellipsis">
          <AttributeFieldElement
            disabled
            :column="availableColumns.find((c) => c.key === item.fieldName)"
            :item="prepareItem(item, item.fromValue)"
          />
        </td>
      </template>
      <template v-slot:toValue="{ item }">
        <td class="text-ellipsis">
          <AttributeFieldElement
            disabled
            :column="availableColumns.find((c) => c.key === item.fieldName)"
            :item="prepareItem(item, item.toValue)"
          />
        </td>
      </template>
      <template v-slot:rejectChangeName="{ item }">
        <td class="text-ellipsis">
          <span v-if="item.rejectChangeName">
            <ResourceListTitle
              :name="item.rejectChangeName"
              open-in-new-tab
              :link="
                modulesStore.getModuleRoute('ticket', 'view', {
                  params: {
                    id: item.rejectChangeId,
                    ticketType: Constants.CHANGE,
                  },
                })
              "
            />
          </span>
          <span v-else>---</span>
        </td>
      </template>
      <template v-slot:actions="{ item }">
        <td class="text-ellipsis">
          <div v-if="!disabled" style="display: inline-flex">
            <VarianceApprovalDrawer
              :item="item"
              :resource="resource"
              :resource-id="resourceId"
              :variance="variance"
              @refresh="refresh"
            />
            <VarianceRejectionDrawer
              :item="item"
              :resource="resource"
              :resource-id="resourceId"
              :variance="variance"
              @refresh="refresh"
            />
          </div>
        </td>
      </template>
    </FlotoCrudContainer>
  </div>
</template>
<script setup>
import { ref, onMounted } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { formatDateTime } from '@/utils/date'
import {
  buildFlatQualificationStructure,
  buildRelationalQualificationStructure,
} from '@data/qualification'
import AttributeFieldElement from '@components/baseline-attribute-component/baseline-attribute-field-element.vue'
import { getSupportedDataApi } from '@modules/asset-management/api/manage-baseline-api'
import ResourceListTitle from '@components/resource/resource-list-title.vue'
import { transformRuleValue } from '@data/baseline'
import { getSummaryVariancesApi } from '../../../asset-api'
import VarianceApprovalDrawer from './variance-approval-drawer.vue'
import VarianceRejectionDrawer from './variance-rejection-drawer.vue'
import BulkActions from './bulk-actions.vue'
import { useModulesStore } from '@/state/modulesStore'
import Constants from '@/constants'
import DetailEmptyState from '@/components/detail-empty-state/detail-empty-state.vue'

defineOptions({ name: 'VarianceList' })

const props = defineProps({
  resourceId: { type: Number, required: true },
  resource: { type: Object, required: true },
  disabled: { type: Boolean, default: false },
})

const emit = defineEmits(['refresh', 'navigate-tab'])
const { tc } = useI18n()
const modulesStore = useModulesStore()
const listRef = ref(null)
const variance = ref({})
const availableColumns = ref([])

const tableColumns = ref([
  { name: `${tc('created_date')}`, key: 'createdTime', width: '150px', minWidth: '150px' },
  { name: `${tc('asset_component')}`, key: 'componentModel' },
  { name: `${tc('attribute_name')}`, key: 'fieldName' },
  { name: `${tc('expected_value')}`, key: 'fromValue' },
  { name: `${tc('current_value')}`, key: 'toValue' },
  { name: `${tc('reference_rollback_request')}`, key: 'rejectChangeName' },
  { name: `${tc('action', 2)}`, key: 'actions', width: '120px' },
])

function getSupportData() {
  return getSupportedDataApi().then((data) => {
    availableColumns.value = data.items
  })
}

function refresh() {
  listRef.value?.refresh()
  emit('refresh')
}

function getSummaryVariances(limit, offset) {
  return getSummaryVariancesApi(
    props.resourceId,
    {
      qualDetails: buildFlatQualificationStructure([
        buildRelationalQualificationStructure(
          'status',
          'in',
          ['unapproved', 'rejected_pending'],
          'enum',
          'db'
        ),
      ]),
    },
    limit,
    offset
  ).then((data) => {
    variance.value = data.items
    return {
      ...data,
      items: data.items.map((i) => ({
        ...i,
        disableSelection: i.status === 'rejected_pending',
      })),
    }
  })
}

function prepareItem(item, value) {
  const col = availableColumns.value.find((c) => c.key === item.fieldName) || {}
  return {
    ...col,
    value: transformRuleValue(value, item.fieldName),
  }
}

onMounted(() => {
  getSupportData()
})
</script>

<style lang="less" scoped>
/* Scoped selector outranks .detail-section-title, so the link-blue title wins. */
.variance-title {
  color: var(--primary);
}
</style>
