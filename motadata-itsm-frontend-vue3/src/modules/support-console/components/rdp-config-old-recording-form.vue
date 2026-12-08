<template>
  <MRow class="px-2" :gutter="0">
    <MCol :lg="12" :sm="12" auto-size>
      <MRow :gutter="0">
        <MCol class="pr-2">
          <FlotoFormItem :label="`${t('remove_older_recordings')}`">
            <MSwitch
              id="remove-older-recording"
              v-model="formData.removeOlderRecordings"
              size="small"
            />
          </FlotoFormItem>
        </MCol>
      </MRow>
      <template v-if="formData.removeOlderRecordings">
        <MRow>
          <MCol class="pr-2" :size="4">
            <FlotoFormItem
              id="duration"
              v-model="formData.duration"
              :label="`${tc('duration')} (${tc('days', 2)} / ${tc('months', 2)})`"
              :rules="durationUnitValidations"
              style="width: 80%"
            >
              <FlotoEstimatedTimePicker
                v-model="formData.duration"
                :allowed-units="['days', 'months']"
                v-model:time-unit="formData.durationUnit"
                as-input
              />
            </FlotoFormItem>
          </MCol>
        </MRow>
      </template>
    </MCol>
  </MRow>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { getValidationRulesForResponseTime } from '../../sla/helpers/utils'

defineOptions({ name: 'RdpConfigOldRecordingForm' })

const props = defineProps({
  formData: { type: Object, required: true },
})

const { t } = useI18n()

const durationUnitValidations = computed(() => {
  const validations = {
    nonzero: true,
    ...getValidationRulesForResponseTime(props.formData.durationUnit),
  }
  return validations
})
</script>
