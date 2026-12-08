<template>
  <FlotoCrudContainer
    ref="list"
    as-table
    :scrollable="(searchable || scrollable) && !noHeight"
    :module-name="moduleName"
    :immediate="!searchable || hideSearchSelector"
    :fetch-fn="fetchTicketFn"
    :columns="tableColumns"
    :selectable="selectable"
    :max-allowed-selection="maxAllowedSelection"
    v-bind="$attrs"
    :use-padding="false"
    @selection-change="emit('selection-change', $event)"
    @pageChange="bulkUpdateErrors = null"
  >
    <template v-if="searchable" #add-controls="{ refreshList }">
      <MRow class="items-center">
        <MCol>
          <h5 class="font-normal inline-block mb-0">
            {{ tc(moduleName, 2) }}
          </h5>
          <span v-if="!hideSearchSelector">
            <FlotoSearchSelector
              :value="currentSelectedSearch"
              exclude-archived-spam-qual
              :allow-pin="false"
              :persist-search="false"
              :module-name="moduleName"
              @change="currentSelectedSearch = $event"
            />
          </span>
        </MCol>
      </MRow>
      <MRow class="my-4">
        <MCol
          :class="{
            invisible:
              ((currentSelectedSearch || {}).systemName || '').indexOf('spam') >= 0 ||
              ((currentSelectedSearch || {}).systemName || '').indexOf('archive') >= 0 ||
              ((currentSelectedSearch || {}).systemName || '') === 'requests watched by me',
          }"
        >
          <FlotoSearchBar
            v-model="searchCriteria"
            :default-value="currentSelectedSearch ? currentSelectedSearch.qualifications : []"
            :should-notify-on-default-change="notifyOnDefaultChange"
            :allow-save-search="false"
            :persist-criteria="false"
            :module-name="moduleName"
            @change="refreshList"
          />
        </MCol>
      </MRow>
    </template>
    <template v-if="bulkUpdateErrors?.length" #before-list>
      <MRow>
        <MCol>
          <MAlert type="error" banner :show-icon="false" class="bulk-update-alert">
            <span class="ml-2 text-secondary-red">
              {{
                t('bulk_update_error', {
                  resource: tc(moduleName, bulkUpdateErrors.length),
                })
              }}
            </span>
            <BulkUpdateErrorDrawer :module-name="moduleName" :errors="bulkUpdateErrors">
              <b
                class="text-underline ml-2 text-secondary-red inline-flex items-center whitespace-nowrap"
                style="text-decoration: underline"
              >
                <span>{{ t('view_error_details') }}</span>
                <MIcon name="chevron-right" class="ml-1" />
              </b>
            </BulkUpdateErrorDrawer>
            <template #close-btn>
              <MIcon name="times" @click="bulkUpdateErrors = null" />
            </template>
          </MAlert>
        </MCol>
      </MRow>
    </template>
    <template v-if="allowBulkAction" #bulk-actions="slotData">
      <BulkActions
        v-bind="slotData"
        :module-name="moduleName"
        :defautl-primary="defautlPrimary"
        @bulk-update-error="handleBulkUpdateErrors"
      />
    </template>
    <template #form>
      <span />
    </template>
    <template #subject="{ item }">
      <td>
        <ResourceListTitle
          :name="item.name"
          :subject="item.subject"
          :requester-name="(item.requesterData || {}).name"
          :requester-email="(item.requesterData || {}).email"
          open-in-new-tab
          :link="
            getModuleRoute('ticket', 'view', {
              params: { id: item.id, ticketType: moduleName },
            })
          "
          v-bind="$attrs"
        />
      </td>
    </template>
    <template v-if="hiddenColumns.indexOf('requesterId') < 0" #requesterId="{ item }">
      <td>
        <FlotoUserDrawer :user-id="item.requesterId" />
      </td>
    </template>
    <template v-if="hiddenColumns.indexOf('assigned_to') < 0" #assigned_to="{ item }">
      <td>
        <FlotoTechnicianPicker show-load-indicator :model-value="item.technicianId" disabled />
      </td>
    </template>
    <template #status="{ item }">
      <td>
        <FlotoStatusPicker
          :module-name="moduleName"
          placeholder="---"
          :model-value="item.statusId"
          disabled
        />
      </td>
    </template>
    <template #priority="{ item }">
      <td>
        <FlotoPriorityPicker :model-value="item.priorityId" placeholder="---" disabled />
      </td>
    </template>
    <template v-if="hiddenColumns.indexOf('due_by') < 0" #due_by="{ item }">
      <td>
        <FlotoDueDatePicker
          :model-value="item.dueBy"
          disabled
          :module-name="moduleName"
          :status-id="item.statusId"
        />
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
import { ref, computed, onMounted, watch } from 'vue'
import cloneDeep from 'lodash/cloneDeep'
import uniq from 'lodash/uniq'
import { transformSearchCriteriasForServer, transformSearchCriteriaForServer } from '@/data/search'
import { searchTicketsApi } from '@/modules/ticket/ticket-api'
import ResourceListTitle from '@/components/resource/resource-list-title.vue'
import BulkActions from '@/modules/ticket/components/bulk-actions.vue'
import BulkUpdateErrorDrawer from '@/modules/ticket/components/bulk-update-error-drawer.vue'
import { useModulesStore } from '@/state/modulesStore'
import { useItemSelectionList } from '@/composables/useItemSelectionList'
import { useI18n } from '@/composables/useI18n'

defineOptions({
  name: 'TicketSelectionList',
  inheritAttrs: false,
})

// Props
const props = defineProps({
  moduleName: { type: String, required: true },
  fetchFn: { type: Function, default: undefined },
  hasActions: { type: Boolean, default: false },
  searchable: { type: Boolean, default: false },
  scrollable: { type: Boolean, default: false },
  selectable: { type: Boolean, default: false },
  allowBulkAction: { type: Boolean, default: false },
  hideSearchSelector: { type: Boolean, default: false },
  defautlPrimary: { type: Object, default: undefined },
  hiddenColumns: {
    type: Array,
    default() {
      return ['due_by', 'assigned_to', 'requesterId']
    },
  },
  excludeItemsById: {
    type: Array,
    default() {
      return []
    },
  },
  hoverableActions: { type: Boolean, default: false },
  maxAllowedSelection: { type: Number, default: 0 },
  notifyOnDefaultChange: { type: Boolean, default: true },
  noHeight: { type: Boolean, default: false },
  skipInit: { type: Boolean, default: false },
})

// Emits
const emit = defineEmits(['selection-change'])

// Composables
const { t, tc } = useI18n()
const { getModuleRoute } = useModulesStore()
const { initModule } = useItemSelectionList()

// Refs
const list = ref(null)
const searchCriteria = ref(transformSearchCriteriasForServer(props.moduleName, []))
const actionSticked = ref([])
const currentSelectedSearch = ref(null)
const bulkUpdateErrors = ref(null)

// Computed
const tableColumns = computed(() => [
  {
    name: `${t('subject')}`,
    key: 'subject',
    widthClass: 'xl:w-6/12 lg:w-5/12 md:w-4/12',
  },
  ...(props.hiddenColumns.indexOf('requesterId') < 0
    ? [{ name: `${t('requester')}`, key: 'requesterId', width: '160px' }]
    : []),
  ...(props.hiddenColumns.indexOf('assigned_to') < 0
    ? [{ name: t('assigned_to'), key: 'assigned_to' }]
    : []),
  { name: `${t('status')}`, key: 'status', width: '160px' },
  { name: `${t('priority')}`, key: 'priority', width: '80px' },
  ...(props.hiddenColumns.indexOf('due_by') < 0
    ? [{ name: t('due_by'), key: 'due_by', width: '220px' }]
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

// Methods
const fetchTicketFn = (limit, offset) => {
  // Avoid initial empty API call until a search is selected in searchable mode
  // TODO ~ this is a workaround to avoid initial empty API call until a search is selected in searchable mode
  if (props.searchable && !props.hideSearchSelector && !currentSelectedSearch.value) {
    return Promise.resolve({ items: [], total: 0 })
  }
  // clone the search criteria to avoid mutating the reactive ref
  const criterias = cloneDeep(searchCriteria.value)

  // exclude specific items if needed
  if (props.excludeItemsById.length) {
    const q = transformSearchCriteriaForServer(props.moduleName, {
      operator: { value: 'not_in' },
      paramName: 'id',
      value: props.excludeItemsById,
      valueType: 'long',
    })
    criterias.quals.push(q)
  }

  // delegate to custom fetchFn if provided, otherwise call default API
  return props.fetchFn
    ? props.fetchFn(props.moduleName, criterias, limit, offset)
    : searchTicketsApi(props.moduleName, criterias, limit, offset)
}

const handleBulkUpdateErrors = (errors) => {
  bulkUpdateErrors.value = errors
}

const refresh = () => {
  if (list.value) {
    list.value.refresh()
  }
}

const stickActionFor = (item) => {
  actionSticked.value = uniq([...actionSticked.value, item.id])
}

const unStickActionFor = (item) => {
  actionSticked.value = actionSticked.value.filter((id) => id !== item.id)
}

// Expose methods for parent components
defineExpose({
  refresh,
})

// Keep local searchCriteria in sync with selected saved search even when
// should-notify-on-default-change is false (e.g., from relation-container)
watch(
  () => currentSelectedSearch.value,
  (newValue, oldValue) => {
    const quals = newValue ? newValue.qualifications || [] : []
    searchCriteria.value = transformSearchCriteriasForServer(props.moduleName, quals)
  },
  { immediate: true }
)

onMounted(() => {
  if (!props.skipInit) {
    initModule(props.moduleName)
  }
})
</script>
