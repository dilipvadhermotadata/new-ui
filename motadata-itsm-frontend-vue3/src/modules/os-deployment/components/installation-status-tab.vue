<template>
  <div class="p-4">
    <FlotoCrudContainer as-table :columns="tableColumns" :fetch-fn="fetchInstallations">
      <template #macAddress="{ item }">
        <td>{{ item.macAddress }}</td>
      </template>

      <template #installationStatus="{ item }">
        <td>
          <MTag :closable="false" :style="getStatusStyle(item.installationStatus)">
            {{ getStatusLabel(item.installationStatus) }}
          </MTag>
        </td>
      </template>

      <template #deploymentStartTime="{ item }">
        <td>{{ item.deploymentStartTime ? datetime(item.deploymentStartTime) : '---' }}</td>
      </template>

      <template #remarks="{ item }">
        <td>
          <span :class="item.installationStatus === 'FAILED' ? 'text-error' : ''">
            {{ item.remarks || '---' }}
          </span>
        </td>
      </template>
    </FlotoCrudContainer>
  </div>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'
import { getTagStyleFromColor, colors } from '@/utils/color'
import { usePreferenceComputed } from '@/state/preference/helpers'
import datetime from '@/filters/datetime'
import { searchInstallationsApi } from '../os-deployment-api'

defineOptions({ name: 'InstallationStatusTab' })

const { t } = useI18n()
const { theme } = usePreferenceComputed()

const props = defineProps({
  resourceId: { type: [String, Number], required: true },
})

const tableColumns = [
  { name: t('mac_address'), key: 'macAddress', width: '25%' },
  { name: t('installation_status'), key: 'installationStatus', width: '25%' },
  { name: t('deployment_start_time'), key: 'deploymentStartTime', width: '25%' },
  { name: t('remark'), key: 'remarks', width: '25%' },
]

function fetchInstallations(limit, offset) {
  return searchInstallationsApi(props.resourceId, null, limit, offset)
}

function getStatusLabel(status) {
  const map = {
    IN_PROGRESS: t('in_progress'),
    FAILED: t('failed'),
  }
  return map[status] || status || '---'
}

function getStatusStyle(status) {
  const map = {
    IN_PROGRESS: getTagStyleFromColor(colors.primary, theme.value),
    FAILED: getTagStyleFromColor(colors.error, theme.value),
  }
  return map[status] || getTagStyleFromColor(colors.primary, theme.value)
}
</script>
