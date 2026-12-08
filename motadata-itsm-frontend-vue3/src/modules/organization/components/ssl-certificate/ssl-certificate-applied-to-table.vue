<template>
  <table class="item-list-table w-full">
    <thead>
      <tr>
        <td>{{ tc('service') }}</td>
        <td>{{ tc('status') }}</td>
        <td>{{ t('last_applied') }}</td>
        <td class="text-center">{{ tc('action') }}</td>
      </tr>
    </thead>
    <tbody>
      <tr v-for="row in rows" :key="row.serviceType">
        <td class="text-ellipsis">{{ serviceTypeLabel(row.serviceType) }}</td>
        <td>
          <MTag
            :closable="false"
            class="cursor-default inline-flex items-center"
            :style="statusTagStyle(row.status)"
          >
            <MIcon :name="statusIcon(row.status)" size="sm" />
            <span class="ml-1">{{ statusLabel(row.status) }}</span>
          </MTag>
        </td>
        <td class="text-ellipsis">{{ row.appliedAt ? formatDateTime(row.appliedAt) : '-' }}</td>
        <td class="text-center">
          <MButton
            v-if="row.status === 'failed'"
            variant="default"
            :shadow="false"
            :loading="retrying === row.serviceType"
            @click="$emit('retry', row.serviceType)"
          >
            <MIcon name="redo" />
            {{ t('retry') }}
          </MButton>
          <span v-else class="text-neutral-light">-</span>
        </td>
      </tr>
    </tbody>
  </table>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { colors } from '@/utils/color'
import { useSslCertificateDisplay } from '../../composables/useSslCertificateDisplay'

defineOptions({ name: 'SslCertificateAppliedToTable' })

const APPLIED_TO_SERVICE_ORDER = ['web_server', 'rdp']

const props = defineProps({
  appliedTo: { type: Array, default: () => [] },
  // serviceType currently being retried, drives the row's button loading state
  retrying: { type: String, default: '' },
})

defineEmits(['retry'])

const { t, tc } = useI18n()
const { serviceTypeLabel, formatDateTime, tagStyle } = useSslCertificateDisplay()

const rows = computed(() =>
  APPLIED_TO_SERVICE_ORDER.map(
    (serviceType) =>
      props.appliedTo.find((item) => item.serviceType === serviceType) || {
        serviceType,
        status: null,
        appliedAt: 0,
      }
  )
)

function statusLabel(status) {
  if (status === 'active') return tc('active')
  if (status === 'failed') return tc('failed')
  return tc('not_configured')
}

function statusIcon(status) {
  if (status === 'active') return 'check-circle'
  if (status === 'failed') return 'exclamation-triangle'
  return 'dot-circle'
}

function statusColor(status) {
  if (status === 'active') return colors.success
  if (status === 'failed') return colors.error
  return colors['neutral-light']
}

function statusTagStyle(status) {
  return tagStyle(statusColor(status))
}
</script>
