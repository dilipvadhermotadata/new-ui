<template>
  <div
    class="p-4"
    :class="{
      'bg-gradient bordered border-neutral-light rounded': markBgColor,
    }"
  >
    <MRow>
      <MCol :size="4">
        <FlotoFormItemReadOnly :label="t('status')">
          {{ rdpRecordingData.removeOlderRecordings ? t('enabled') : t('disabled') }}
        </FlotoFormItemReadOnly>
      </MCol>
      <MCol :size="4">
        <FlotoFormItemReadOnly :label="`${tc('duration')} (${tc('days', 2)} / ${tc('months', 2)})`">
          <template v-if="rdpRecordingData.duration">
            {{ rdpRecordingData.duration }}
            {{ tc(rdpRecordingData.durationUnit) }}
          </template>
          <template v-else> --- </template>
        </FlotoFormItemReadOnly>
      </MCol>
    </MRow>
  </div>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'RdpConfigOldRecordingItem' })

defineProps({
  rdpRecordingData: { type: Object, required: true },
  markBgColor: { type: Boolean, default: true },
  disabled: { type: Boolean, default: false },
})

const { t, tc } = useI18n()
</script>
