<template>
  <FlotoAnchorLink :aria-label="tc('show_history')" @click="triggerDrawer">
    <slot name="trigger">
      <MTooltip>
        <template #trigger>
          <MButton variant="transparent" class="small-icon-button">
            <MIcon name="history" />
          </MButton>
        </template>
        {{ tc('show_history') }}
      </MTooltip>
    </slot>
    <FlotoDrawer width="60%" :open="isDrawerOpen" @hide="handleHide">
      <template #title>
        {{ tc('warranty_sync_history') }}
      </template>
      <template #trigger>
        <span />
      </template>
      <FlotoCrudContainer
        ref="list"
        as-table
        prepend-new-item
        :fetch-fn="fetchFn"
        :columns="tableColumns"
      >
        <template #syncDate="{ item }">
          <td class="text-ellipsis">
            {{ !item.syncDate ? '---' : datetime(item.syncDate) }}
          </td>
        </template>
        <template #devicesProcessed="{ item }">
          <td class="text-ellipsis">
            {{ item.devicesProcessed }}
          </td>
        </template>
        <template #devicesFailed="{ item }">
          <td class="text-ellipsis">
            <FailedDeviceDetailDrawer
              v-if="item.devicesFailed > 0"
              :resource="item"
              :devices="item.devicesFailed"
              user-type="failed_user"
            />
            <span v-else>{{ item.devicesFailed }}</span>
          </td>
        </template>
        <template #devicesSkipped="{ item }">
          <td class="text-ellipsis">
            {{ item.devicesSkipped }}
          </td>
        </template>
        <template #devicesUpdated="{ item }">
          <td class="text-ellipsis">
            {{ item.devicesUpdated }}
          </td>
        </template>
        <template #status="{ item }">
          <td class="text-ellipsis">
            {{ tc(item.status) }}
          </td>
        </template>
      </FlotoCrudContainer>
      <template #actions="{ hide }">
        <MButton variant="default" @click="hide">
          {{ t('cancel') }}
        </MButton>
      </template>
    </FlotoDrawer>
  </FlotoAnchorLink>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import datetime from '@/filters/datetime'
import { getWarrantySyncHistoryApi } from '../../api/warranty-sync-api'
import FailedDeviceDetailDrawer from './failed-device-drawer.vue'

defineOptions({
  name: 'WarrantySyncHistoryDrawer',
})

const props = defineProps({
  resourceId: { type: Number, required: true },
})

const { t, tc } = useI18n()

const isDrawerOpen = ref(false)

const tableColumns = computed(() => [
  { name: tc('sync_date'), key: 'syncDate' },
  { name: tc('devices_processed'), key: 'devicesProcessed' },
  { name: tc('devices_updated'), key: 'devicesUpdated' },
  { name: tc('devices_skipped'), key: 'devicesSkipped' },
  { name: tc('devices_failed'), key: 'devicesFailed' },
  { name: tc('status'), key: 'status' },
])

const fetchFn = (limit, offset) => {
  return getWarrantySyncHistoryApi(props.resourceId, limit, offset)
}

const triggerDrawer = () => {
  setTimeout(() => {
    isDrawerOpen.value = true
  }, 100)
}

const handleHide = () => {
  setTimeout(() => {
    isDrawerOpen.value = false
  }, 400)
}
</script>
