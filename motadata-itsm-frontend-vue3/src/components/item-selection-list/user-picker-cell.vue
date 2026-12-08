<template>
  <FlotoDepartmentPicker
    v-if="column.key === 'departmentId'"
    :model-value="item.department"
    placeholder="---"
    disabled
    text-only
  />
  <FlotoLocationPicker
    v-else-if="column.key === 'locationId' && item.location"
    :model-value="item.location"
    placeholder="---"
    size="small"
    disabled
    text-only
  />
  <span v-else-if="isPhoneColumn" class="ltr-value">{{ item[column.key] || '---' }}</span>
  <span v-else-if="column.key === 'managerId'">{{ managerName }}</span>
  <span v-else-if="column.key === 'companyId'">{{ companyNames }}</span>
  <!-- The picker search API may omit vip; "No" would misreport a VIP requester. -->
  <span v-else-if="column.key === 'vip'">
    {{ item.vip == null ? '---' : item.vip ? tc('yes') : tc('no') }}
  </span>
  <span v-else-if="column.key === 'usersupportLevel'">{{ supportLevelText }}</span>
  <!-- Empty group pickers still draw a dropdown chevron; show plain text instead. -->
  <span v-else-if="column.key === 'usertechgroup' && !groupIds.length">---</span>
  <FlotoTechnicianGroupPicker
    v-else-if="column.key === 'usertechgroup' && type === 'technician'"
    :model-value="item.groups"
    placeholder="---"
    disabled
    multiple
    as-tag
  />
  <FlotoRequesterGroupPicker
    v-else-if="column.key === 'usertechgroup'"
    :model-value="item.requesterGroupId"
    placeholder="---"
    disabled
    multiple
    as-tag
  />
  <ListTableCustomFieldValue
    v-else-if="isCustomFieldColumn(column.key)"
    :module-name="type"
    :column="column"
    :item="item"
  />
  <span v-else>---</span>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import ListTableCustomFieldValue from '@components/table/list-table-custom-field-value.vue'
import { isCustomFieldColumn } from './user-picker-columns.js'

defineOptions({ name: 'UserPickerCell' })

const props = defineProps({
  type: { type: String, required: true },
  column: { type: Object, required: true },
  item: { type: Object, required: true },
  managerMap: { type: Object, default: () => ({}) },
  companyMap: { type: Object, default: () => ({}) },
})

const { t, tc } = useI18n()

// Read-only text: FlotoSupportLevelPicker draws a dropdown chevron even when disabled.
const supportLevelText = computed(() => {
  const levels = (props.item.supportLevel || []).filter(Boolean)
  return levels.length
    ? levels.map((l) => `${t('tier')} ${String(l).replace(/^tier/, '')}`).join(', ')
    : '---'
})

const isPhoneColumn = computed(
  () => ['contactNo', 'altContactNo1', 'altContactNo2'].indexOf(props.column.key) >= 0
)

const groupIds = computed(
  () => (props.type === 'technician' ? props.item.groups : props.item.requesterGroupId) || []
)

const managerName = computed(() => props.managerMap[props.item.managerId] || '---')

const companyNames = computed(() => {
  const names = (props.item.companyId || []).map((id) => props.companyMap[id]).filter(Boolean)
  return names.length ? names.join(', ') : '---'
})
</script>
