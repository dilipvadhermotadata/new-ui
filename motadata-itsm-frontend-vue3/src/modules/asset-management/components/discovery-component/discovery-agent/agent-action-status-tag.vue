<template>
  <MTag v-if="status" :closable="false" :style="statusStyle" class="px-2 py-0.5">
    {{ tc(status) }}
  </MTag>
  <span v-else>---</span>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { usePreferenceComputed } from '@/state/preference/helpers'
import { getTagStyleFromColor, colors } from '@utils/color'

defineOptions({ name: 'AgentActionStatusTag' })

const props = defineProps({
  // A task stage (remoteDeployStage) or an agent row's execution status.
  status: { type: String, default: undefined },
})

const { tc } = useI18n()
const { theme } = usePreferenceComputed()

const STATUS_COLORS = {
  draft: 'neutral-lighter',
  ready_to_deploy: 'warning-light',
  in_progress: 'primary',
  completed: 'success',
  partial_completed: 'success-partial',
  cancelled: 'neutral-regular',
  expired: 'neutral-light',
  awaiting_endpoint_delivery: 'warning-light',
  queued_on_endpoint: 'warning-light',
  installing: 'primary',
  successful: 'success',
  failed: 'error',
}

const statusStyle = computed(() =>
  getTagStyleFromColor(colors[STATUS_COLORS[props.status] || 'neutral-lighter'], theme.value)
)
</script>
