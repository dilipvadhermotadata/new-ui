<template>
  <!-- Same tinted pill as the deployment status (ExecutionStatusCell `pill`), with a status icon. -->
  <MTooltip v-if="currentConfig" placement="top" :disabled="!errorMessage">
    <template #trigger>
      <DetailTagPill :color="tagColor" :icon="currentConfig.icon" data-test="scan-status-pill">
        <span class="block overflow-hidden text-ellipsis whitespace-nowrap">
          {{ statusLabel }}
        </span>
      </DetailTagPill>
    </template>
    <span v-if="errorMessage">{{ errorMessage }}</span>
  </MTooltip>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { colors } from '@/utils/color'
import DetailTagPill from '@/components/detail-card/detail-tag-pill.vue'

defineOptions({ name: 'ScanStatusIcon' })

const { t } = useI18n()

const props = defineProps({
  status: { type: String, default: null },
  timestamp: { type: Number, default: null },
  scanType: { type: String, required: true },
  errorMessage: { type: String, default: null },
})

const STATUS_CONFIG = Object.freeze({
  IN_PROGRESS: { icon: 'inProcess', color: 'warning', label: 'in_progress' },
  COMPLETED: { icon: 'check-circle', color: 'success', label: 'completed' },
  FAILED: { icon: 'exclamation-triangle', color: 'error', label: 'failed' },
})

const normalizedStatus = computed(() => {
  const s = (props.status || '').toUpperCase()
  if (s === 'IN_PROGRESS') return 'IN_PROGRESS'
  if (s === 'SUCCESS' || s === 'COMPLETED') return 'COMPLETED'
  if (s === 'FAILED') return 'FAILED'
  return 'NA'
})

const currentConfig = computed(() => STATUS_CONFIG[normalizedStatus.value])

const tagColor = computed(() => colors[currentConfig.value?.color] || colors['neutral-light'])

const statusLabel = computed(() => (currentConfig.value ? t(currentConfig.value.label) : ''))
</script>
