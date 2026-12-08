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
          {{ cleanRdpRecordingData.cleanRdpEventData ? t('enabled') : t('disabled') }}
        </FlotoFormItemReadOnly>
      </MCol>
      <MCol :size="4">
        <FlotoFormItemReadOnly :label="`${tc('duration')} (${tc('days', 2)} / ${tc('months', 2)})`">
          <template v-if="cleanRdpRecordingData.cleanRdpEventDataDuration">
            {{ cleanRdpRecordingData.cleanRdpEventDataDuration }}
            {{ tc(cleanRdpRecordingData.cleanRdpEventDataDurationUnit) }}
          </template>
          <template v-else> --- </template>
        </FlotoFormItemReadOnly>
      </MCol>
    </MRow>
  </div>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'CleanRdpRecordingItem' })

defineProps({
  cleanRdpRecordingData: { type: Object, required: true },
  markBgColor: { type: Boolean, default: true },
  disabled: { type: Boolean, default: false },
})

const { t, tc } = useI18n()
</script>
