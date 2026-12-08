<template>
  <AnalyticsCard
    icon="map-pin"
    color="var(--page-link-color)"
    :title="t('status_by_remote_office')"
    title-size="md"
    head-spacing="sm"
  >
    <div class="mb-3">
      <FlotoDropdownPicker v-model="model" :options="officeOptions" as-input />
    </div>

    <StatusBreakdownList
      :status-data="currentOfficeData"
      :total-label="t('total_installations')"
      @open-other="otherStatusDrawerVisible = true"
    />

    <ExecutionStatusBreakdownDrawer
      v-model:open="otherStatusDrawerVisible"
      :points="groupExecutionStatusPoints(currentOfficeData).other"
      :title="t('other_status_breakdown')"
    />
  </AnalyticsCard>
</template>

<script setup>
import { computed, watch, ref, onMounted } from 'vue'
import { getRemoteOfficesApi } from '@/modules/patch-management/api/remote-office-api'
import { useI18n } from '@/composables/useI18n'
import { groupExecutionStatusPoints } from '@/data/execution-status-points'
import ExecutionStatusBreakdownDrawer from './execution-status-breakdown-drawer.vue'
import AnalyticsCard from './analytics-card.vue'
import StatusBreakdownList from './status-breakdown-list.vue'

defineOptions({ name: 'RemoteOfficeStatus' })

const props = defineProps({
  modelValue: { type: String, default: '' },
  remoteOfficeSummary: { type: Object, default: () => ({}) },
  remoteOfficeIds: { type: Array, default: () => [] },
})

const { t } = useI18n()
const emit = defineEmits(['update:modelValue'])
const remoteOfficeList = ref([])
const otherStatusDrawerVisible = ref(false)

const model = computed({
  get: () => props.modelValue,
  set: (v) => emit('update:modelValue', v),
})

const currentOfficeData = computed(() => props.remoteOfficeSummary?.[model.value]?.statusdata || {})

const officeOptions = computed(() => {
  // Prefer fetched options with names
  if ((remoteOfficeList.value || []).length > 0) {
    return remoteOfficeList.value.map((o) => ({
      key: o.id,
      text: o.name || t('office_with_id', { id: o.id }),
    }))
  }

  return (props.remoteOfficeIds || []).map((id) => ({
    key: id,
    text: t('office_with_id', { id }),
  }))
})

function getRemoteOffices(ids) {
  if (!ids || !Array.isArray(ids) || ids.length === 0) {
    remoteOfficeList.value = []
    return Promise.resolve({ items: [] })
  }
  // Convert ids to numbers and filter out invalid values
  const validIds = ids
    .map((id) => {
      const numId = typeof id === 'string' ? Number(id) : id
      return isNaN(numId) ? null : numId
    })
    .filter((id) => id !== null)

  if (validIds.length === 0) {
    remoteOfficeList.value = []
    return Promise.resolve({ items: [] })
  }

  return getRemoteOfficesApi({ ids: validIds }, undefined, undefined, {
    archived: true,
  })
    .then((data) => {
      remoteOfficeList.value = data.items || []
      return data
    })
    .catch(() => {
      remoteOfficeList.value = []
      return { items: [] }
    })
}

onMounted(() => {
  getRemoteOffices(props.remoteOfficeIds)
})

// Ensure default selection is the first option available
watch(
  () => officeOptions.value,
  (opts) => {
    const keys = (opts || []).map((o) => o.key)
    if (!props.modelValue && keys.length > 0) {
      emit('update:modelValue', keys[0])
    } else if (props.modelValue && keys.length > 0 && !keys.includes(props.modelValue)) {
      emit('update:modelValue', keys[0])
    }
  },
  { immediate: true, deep: true }
)

watch(
  () => props.remoteOfficeIds,
  (newIds) => {
    getRemoteOffices(newIds)
  }
)
</script>
