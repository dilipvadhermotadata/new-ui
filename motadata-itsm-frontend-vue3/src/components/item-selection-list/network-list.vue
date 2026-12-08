<template>
  <FlotoCrudContainer
    ref="list"
    as-table
    :fetch-fn="getNetworks"
    :columns="tableColumns"
    :selectable="selectable"
    :max-allowed-selection="maxAllowedSelection"
    @selection-change="emit('selection-change', $event)"
  >
    <template #createdBy="{ item }">
      <td class="text-ellipsis">
        <FlotoTechnicianPicker :model-value="item.createdBy" disabled />
        <small class="text-neutral pl-8">
          {{ datetime(item.createdAt, undefined, true) }}
        </small>
      </td>
    </template>
    <template #updatedBy="{ item }">
      <td class="text-ellipsis">
        <FlotoTechnicianPicker :model-value="item.updatedBy" disabled />
        <small class="text-neutral pl-8">
          {{ datetime(item.updatedAt, undefined, true) }}
        </small>
      </td>
    </template>
    <template #form>
      <span />
    </template>
    <template #default="slotData">
      <slot v-bind="slotData"></slot>
    </template>
  </FlotoCrudContainer>
</template>

<script setup>
import { ref, computed } from 'vue'
import { getNetworkScanApi } from '@/modules/asset-management/api/network-scan-api'
import { useI18n } from '@/composables/useI18n'
import datetime from '@/filters/datetime'

defineOptions({
  name: 'NetworkSelectionList',
})

const props = defineProps({
  maxAllowedSelection: {
    type: Number,
    default() {
      return 1
    },
  },
  hasActions: { type: Boolean, default: false },
  selectable: { type: Boolean, default: false },
})

const emit = defineEmits(['selection-change'])

const { t, tc } = useI18n()

const list = ref(null)

const tableColumns = computed(() => [
  { name: `${t('name')}`, key: 'name' },
  {
    name: `${t('created_by')}`,
    key: 'createdBy',
  },
  ...(props.hasActions
    ? [
        {
          name: tc('action', 2),
          key: 'actions',
          minWidth: '80px',
        },
      ]
    : []),
])

const getNetworks = (limit, offset) => {
  return getNetworkScanApi({}, limit, offset)
}

const refresh = () => {
  list.value.refresh()
}

defineExpose({
  refresh,
})
</script>
