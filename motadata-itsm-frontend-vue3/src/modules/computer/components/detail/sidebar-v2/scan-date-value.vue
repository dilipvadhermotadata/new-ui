<template>
  <div class="flex min-w-0 items-center justify-between gap-2">
    <!-- The status pill leaves the date too little room at normal sidebar
         widths, so the full date is always one hover away. -->
    <MTooltip v-if="timestamp" placement="top">
      <template #trigger>
        <span class="truncate">{{ datetime(timestamp) }}</span>
      </template>
      {{ datetime(timestamp) }}
    </MTooltip>
    <span v-else>---</span>
    <ScanStatusIcon
      :status="status"
      :timestamp="timestamp"
      :scan-type="scanType"
      :error-message="errorMessage"
    />
  </div>
</template>

<script setup>
import datetime from '@/filters/datetime'
import ScanStatusIcon from '../../scan-status-icon.vue'

defineOptions({ name: 'ScanDateValue' })

defineProps({
  timestamp: { type: Number, default: null },
  status: { type: String, default: null },
  scanType: { type: String, required: true },
  errorMessage: { type: String, default: null },
})
</script>
