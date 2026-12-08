<template>
  <MRow class="px-2" :gutter="0">
    <MCol :lg="12" :sm="12" auto-size>
      <MRow :gutter="0">
        <MCol class="pr-2">
          <FlotoFormItem :label="__t('rdp_event_data_cleanup')">
            <MSwitch id="clean-rdp-event-data" v-model="formData.cleanRdpEventData" size="small" />
          </FlotoFormItem>
        </MCol>
      </MRow>
      <template v-if="formData.cleanRdpEventData">
        <MRow>
          <MCol class="pr-2" :size="4">
            <FlotoFormItem
              id="clean-rdp-event-data-duration"
              v-model="formData.cleanRdpEventDataDuration"
              :label="`${tc('duration')} (${tc('days', 2)} / ${tc('months', 2)})`"
              :rules="durationUnitValidations"
              style="width: 80%"
            >
              <FlotoEstimatedTimePicker
                v-model="formData.cleanRdpEventDataDuration"
                :allowed-units="['days', 'months']"
                v-model:time-unit="formData.cleanRdpEventDataDurationUnit"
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

defineOptions({ name: 'CleanRdpRecordingForm' })

const props = defineProps({
  formData: { type: Object, required: true },
})

const { __t, tc } = useI18n()

const durationUnitValidations = computed(() => {
  const validations = {
    nonzero: true,
    ...getValidationRulesForResponseTime(props.formData.cleanRdpEventDataDurationUnit),
  }
  return validations
})
</script>
