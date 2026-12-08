<template>
  <div>
    <MRow :gutter="0">
      <MCol :size="6" class="px-2">
        <FlotoFormItem
          id="asset-type-id-picker"
          :placeholder="tc('asset_type')"
          :label="tc('asset_type')"
          rules="required|nonzero"
          v-model="formData.assetTypeId"
        >
          <FlotoAssetTypePicker
            v-model="formData.assetTypeId"
            as-input
            mandatory
            :available-asset-type="requiredAssetTypes"
            system-name="Windows Desktop"
            :disabled="Boolean(formData.id) || isUpdateable"
          />
        </FlotoFormItem>
      </MCol>
    </MRow>
    <MRow :gutter="0">
      <MCol :size="12" class="px-2">
        <FlotoFormItem
          id="logging-preference"
          :placeholder="tc('logging_preference')"
          :label="tc('logging_preference')"
          rules="required"
          v-model="formData.loggingPref"
        >
          <MCheckboxGroup
            v-model="formData.loggingPref"
            name="title here"
            class="my-2 flex"
            :disabled="isUpdateable"
          >
            <MCheckbox
              v-for="option in loggingPreferenceTypeOptions"
              :key="option.value"
              :value="option.value"
            >
              {{ option.text }}
            </MCheckbox>
          </MCheckboxGroup>
        </FlotoFormItem>
      </MCol>
    </MRow>
    <MRow v-if="(formData.loggingPref || []).indexOf('time_based_logging') >= 0" :gutter="0">
      <MCol :size="6" class="px-2">
        <FlotoFormItem
          id="logging-interval"
          :label="t('logging_interval')"
          :rules="loggingIntervalConfigValidations"
          :disabled="isUpdateable"
          v-model="formData.intervalTime"
        >
          <FlotoEstimatedTimePicker
            v-model="formData.intervalTime"
            :allowed-units="['hours', 'minutes', 'days']"
            v-model:time-unit="formData.intervalTimeUnit"
            use-as-distance-range
            as-input
            :disabled="isUpdateable"
          />
        </FlotoFormItem>
      </MCol>
    </MRow>
    <MRow v-if="(formData.loggingPref || []).indexOf('distance_based_logging') >= 0" :gutter="0">
      <MCol :size="6" class="px-2">
        <FlotoFormItem
          id="logging-distance"
          :label="t('logging_distance')"
          :rules="loggingRangeConfigValidations"
          :disabled="isUpdateable"
          v-model="formData.loggingRange"
        >
          <FlotoEstimatedTimePicker
            v-model="formData.loggingRange"
            :allowed-units="['miles', 'km']"
            :precision="2"
            :additional-units="loggingRangeUnitOptions"
            v-model:time-unit="formData.loggingRangeUnit"
            as-input
            :disabled="isUpdateable"
          />
        </FlotoFormItem>
      </MCol>
    </MRow>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import {
  getValidationRulesForIntervalTime,
  getValidationRulesForLoggingRange,
} from '@/modules/sla/helpers/utils.js'

defineOptions({ name: 'GeolocationHistoryPreferenceForm' })

const { t, tc } = useI18n()

const props = defineProps({
  formData: { type: Object, required: true },
})

const isUpdateable = Boolean(props.formData.updatebleOob === false)

const loggingIntervalConfigValidations = computed(() => {
  return {
    required: true,
    nonzero: true,
    ...getValidationRulesForIntervalTime(props.formData.intervalTimeUnit),
  }
})

const loggingRangeConfigValidations = computed(() => {
  return {
    required: true,
    ...getValidationRulesForLoggingRange(props.formData.loggingRangeUnit),
  }
})

const loggingPreferenceTypeOptions = computed(() => [
  { text: tc('time_based_logging'), value: 'time_based_logging' },
  {
    text: tc('distance_based_logging'),
    value: 'distance_based_logging',
  },
])

const loggingRangeUnitOptions = computed(() => [
  { text: tc('mile'), value: 'miles', key: 'miles' },
  {
    text: tc('km'),
    value: 'km',
    key: 'km',
  },
])

const requiredAssetTypes = ['Windows Desktop', 'Windows Laptop', 'Windows Server', 'HyperV Server']
</script>
