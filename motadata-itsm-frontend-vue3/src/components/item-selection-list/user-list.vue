<template>
  <FlotoCrudContainer
    ref="list"
    as-table
    :immediate="true"
    :scrollable="scrollable"
    :fetch-fn="fetchUserFn"
    :delete-fn="deleteUserFn"
    :columns="tableColumns"
    :selectable="selectable"
    :paging="true"
    v-bind="$attrs"
    @selection-change="$emit('selection-change', $event)"
  >
    <template v-slot:add-controls="{ refreshList }">
      <MRow v-if="searchable" :gutter="0" class="items-center">
        <MCol :size="12" class="flex items-center mb-4">
          <!-- ant-col's display:block beats the col's flex class, so lay out in an inner row -->
          <div class="flex items-center w-full min-w-0">
            <div class="flex-1 min-w-0">
              <FlotoSearchBar
                ref="searchBar"
                :allow-save-search="false"
                :persist-criteria="false"
                :module-name="Constants.USER"
                :exclude-search-params="excludedSearchParams"
                @change="applyCriteria($event, refreshList)"
              />
            </div>
            <ColumnSelector
              v-if="columnSelectable"
              class="ml-2"
              :model-value="pickerColumns"
              :column-order="pickerColumns.map((c) => c.key)"
              :available-columns="availablePickerColumns"
              @change="($event) => updatePickerColumns($event, refreshList)"
            />
          </div>
        </MCol>
      </MRow>
    </template>
    <template v-slot:form>
      <span />
    </template>
    <template v-if="$slots['bulk-actions']" v-slot:bulk-actions="slotData">
      <slot name="bulk-actions" v-bind="slotData" />
    </template>
    <template v-slot:name="{ item }">
      <td class="text-ellipsis">{{ item.name }} {{ item.archived ? `(${t('archived')})` : '' }}</td>
    </template>
    <template v-slot:email="{ item }">
      <td class="text-ellipsis">
        {{ item.email || '---' }}
      </td>
    </template>
    <template v-slot:userLogOnName="{ item }">
      <td class="text-ellipsis">
        {{ item.userLogOnName || '---' }}
      </td>
    </template>
    <template v-slot:department="{ item }">
      <td class="text-ellipsis">
        <FlotoDepartmentPicker
          :model-value="item.department"
          placeholder="---"
          disabled
          text-only
        />
      </td>
    </template>
    <template v-slot:location="{ item }">
      <td class="text-ellipsis">
        <FlotoLocationPicker
          v-if="item.location"
          :model-value="item.location"
          placeholder="---"
          size="small"
          disabled
          text-only
        />
        <span v-else>---</span>
      </td>
    </template>
    <template v-for="column in extraColumns" :key="column.key" v-slot:[column.key]="cell">
      <slot :name="column.key" v-bind="cell" />
    </template>
    <template v-for="column in pickerCellColumns" :key="column.key" #[column.key]="{ item }">
      <td class="text-ellipsis">
        <UserPickerCell
          :type="type"
          :column="column"
          :item="item"
          :manager-map="managerMap"
          :company-map="companyMap"
        />
      </td>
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
            :class="{ invisible: !item.canDelete }"
            :message="t('confirm_remove_item', { item: tc('user') })"
            @confirm="remove"
          />
        </slot>
      </td>
      <!-- <td align="right">
        <FlotoDeleteBtn
          :class="{ invisible: !item.canDelete }"
          :message="t('confirm_remove_item', { item: tc('user') })"
          @confirm="remove"
        />
      </td> -->
    </template>
    <!-- Forwarded only when supplied, so pickers keep the container's default. -->
    <template v-if="slots['no-data']" #no-data>
      <slot name="no-data" />
    </template>
    <template v-slot="slotData">
      <slot v-bind="slotData"></slot>
    </template>
  </FlotoCrudContainer>
</template>

<script setup>
import { ref, computed, onMounted, watch, useSlots } from 'vue'
import Uniq from 'lodash/uniq'
import { getUsersApi, getUsersExtendedInfoApi, deleteUserApi } from '@modules/users/users-api'
import { useMspConfigStore } from '@/state/msp-config'
import { usePreferenceComputed, usePreferenceMethods } from '@/state/preference/helpers'
import { useFormComputed, useFormMethods } from '@/state/form/helpers'
import { useLicenseComputed } from '@/state/license/helpers'
import { getCompaniesApi } from '@modules/organization/company-api'
import { flattenFields } from '@data/form'
import { useI18n } from '@/composables/useI18n'
import ColumnSelector from '@components/crud/column-selector.vue'
import UserPickerCell from './user-picker-cell.vue'
import { getAvailablePickerColumns, resolvePickerColumns } from './user-picker-columns.js'
import Constants from '@constants'
defineOptions({
  name: 'UserList',
})

const props = defineProps({
  fetchFn: { type: Function, default: undefined },
  deleteFn: { type: Function, default: undefined },
  type: { type: String, required: true },
  hasActions: { type: Boolean, default: false },
  searchable: { type: Boolean, default: true },
  selectable: { type: Boolean, default: false },
  scrollable: { type: Boolean, default: true },
  hiddenColumns: {
    type: Array,
    default() {
      return ['contactNo']
    },
  },
  // Caller-owned columns ({ name, key }); the caller renders each cell through a slot named by key.
  extraColumns: { type: Array, default: () => [] },
  hoverableActions: { type: Boolean, default: false },
  excludeItemsById: {
    type: Array,
    default() {
      return []
    },
  },
  columnSelectable: { type: Boolean, default: false },
})

const emit = defineEmits(['selection-change'])
const slots = useSlots()

const { t, tc } = useI18n()
const mspConfigStore = useMspConfigStore()

const list = ref(null)
const searchBar = ref(null)
const searchCriterias = ref({
  quals: [],
})
const searchCriteria = ref([])
const actionSticked = ref([])
const managerMap = ref({})
const companyMap = ref({})

const { pickerSelectionColumns } = usePreferenceComputed()
const { updateModulePreference } = usePreferenceMethods()
const { userForm } = useFormComputed()
const { fetchForm } = useFormMethods()
const { hasProjectRequesterLicense } = useLicenseComputed()

const availablePickerColumns = computed(() => {
  if (!props.columnSelectable) return []
  return getAvailablePickerColumns(props.type, flattenFields(userForm.value?.fields || []), {
    enableMsp: enableMsp.value,
    hasProjectRequesterLicense: hasProjectRequesterLicense.value,
  })
})

const pickerColumns = computed(() =>
  resolvePickerColumns(availablePickerColumns.value, pickerSelectionColumns.value(props.type))
)

// name/email/userLogOnName already have dedicated slots above.
const pickerCellColumns = computed(() =>
  props.columnSelectable
    ? pickerColumns.value.filter((c) => ['name', 'email', 'userLogOnName'].indexOf(c.key) === -1)
    : []
)

const actionColumns = computed(() =>
  props.hasActions
    ? [{ name: `${tc('action')}`, key: 'actions', width: '120px', align: 'left' }]
    : []
)

const tableColumns = computed(() =>
  props.columnSelectable
    ? [
        ...pickerColumns.value.map((c) => ({
          name: c.name,
          key: c.key,
          ...(c.minWidth ? { minWidth: c.minWidth } : {}),
        })),
        ...actionColumns.value,
      ]
    : legacyTableColumns.value
)

const legacyTableColumns = computed(() => [
  { name: `${t('name')}`, key: 'name' },
  { name: `${tc('email')}`, key: 'email' },
  ...(props.hiddenColumns.indexOf('userLogOnName') < 0
    ? [{ name: `${tc('logon_name')}`, key: 'userLogOnName' }]
    : []),
  ...(props.hiddenColumns.indexOf('department') < 0
    ? [{ name: `${tc('department')}`, key: 'department' }]
    : []),
  ...(props.hiddenColumns.indexOf('contactNo') < 0
    ? [{ name: `${tc('contact_no')}`, key: 'contactNo' }]
    : []),
  ...(props.hiddenColumns.indexOf('location') < 0
    ? [{ name: `${tc('location')}`, key: 'location' }]
    : []),
  ...props.extraColumns,
  ...actionColumns.value,
])

const enableMsp = computed(() => mspConfigStore.enableMsp)

const excludedSearchParams = computed(() => {
  let excludedParams = !enableMsp.value ? ['companyIds'] : []
  if (props.type === 'technician') {
    excludedParams.push('vip', 'ldapUser')
  } else {
    excludedParams.push(
      'doNotDisturb',
      'allowToLogin',
      'allowWorkDelegationForSelf',
      'allowWorkDelegationForTeam',
      'roles'
    )
  }
  return excludedParams
})

const applyCriteria = (searchCriteriaValue, refreshList) => {
  searchCriterias.value = searchCriteriaValue
  refreshList()
}

const fetchUserFn = (limit, offset, sort) => {
  const filter = {}
  if (props.excludeItemsById.length) {
    filter.excludedIds = props.excludeItemsById
  }
  if (props.fetchFn) {
    return props
      .fetchFn(props.type, searchCriterias.value, limit, offset)
      .then((result) => {
        resolvePickerLookups(result?.items || [])
        return result
      })
      .catch((error) => {
        console.error('Error in fetchFn:', error)
        throw error
      })
  } else {
    // The column grid's extra fields are served only by extended-info.
    const request = props.columnSelectable
      ? getUsersExtendedInfoApi(props.type, filter, searchCriterias.value, limit, offset)
      : getUsersApi(props.type, filter, searchCriterias.value, limit, offset)
    return request
      .then((result) => {
        resolvePickerLookups(result?.items || [])
        return result
      })
      .catch((error) => {
        console.error('Error in getUsersApi:', error)
        throw error
      })
  }
}

const deleteUserFn = ({ id }) => {
  if (props.deleteFn) {
    return props.deleteFn(props.type, id)
  } else {
    return deleteUserApi(props.type, id)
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

const hasPickerColumn = (key) => pickerCellColumns.value.some((c) => c.key === key)

// Paging fast can resolve an older page's lookup last; only the latest request may write.
let lookupRequestId = 0

// Manager/company are stored as ids; resolve the page's names in one batched call each.
const resolvePickerLookups = (items) => {
  if (!props.columnSelectable || !items.length) return
  const requestId = ++lookupRequestId
  const isLatest = () => requestId === lookupRequestId
  if (hasPickerColumn('managerId')) {
    const ids = Uniq(items.map((i) => i.managerId).filter(Boolean))
    if (ids.length) {
      getUsersApi('requester', { ids }, { quals: [] }, ids.length, 0, { archived: true })
        .then((data) => {
          if (!isLatest()) return
          managerMap.value = Object.fromEntries((data.items || []).map((u) => [u.id, u.name]))
        })
        // A failed lookup only leaves the cells as '---'.
        .catch(() => {})
    }
  }
  if (hasPickerColumn('companyId')) {
    const ids = Uniq(items.flatMap((i) => i.companyId || []).filter(Boolean))
    if (ids.length) {
      getCompaniesApi({ ids }, ids.length, 0, { archived: true })
        .then((data) => {
          if (!isLatest()) return
          companyMap.value = Object.fromEntries(
            (data.items || []).map((c) => [c.id, c.displayName || c.name])
          )
        })
        .catch(() => {})
    }
  }
}

const updatePickerColumns = (value, refreshList) => {
  return (
    updateModulePreference({
      moduleName: props.type,
      columnsForPickerSelection: value.map((c) => c.key),
    })
      .then(() => refreshList())
      // The API client already shows the error toast; the saved columns stay unchanged.
      .catch(() => {})
  )
}

onMounted(() => {
  if (props.columnSelectable) {
    fetchForm(Constants.USER)
  }
})

watch(
  () => props.fetchFn,
  (newVal) => {}
)

defineExpose({
  refresh,
})
</script>
