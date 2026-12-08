<template>
  <MRow class="px-2" :gutter="0">
    <MCol :lg="12" :sm="12" auto-size>
      <MRow :gutter="0">
        <MCol class="pr-2">
          <FlotoFormItem id="enabled-switch" :label="tc('change_log_archive')">
            <MSwitch v-model="formData.archiveAssetChangeLog" size="small" />
          </FlotoFormItem>
        </MCol>
      </MRow>
      <template v-if="formData.archiveAssetChangeLog">
        <MRow>
          <MCol class="pr-2" :size="4">
            <FlotoFormItem
              id="asset-change-log-time"
              :label="tc('asset_change_log_time')"
              :model-value="formData.archiveAssetChangeLogTime"
              :rules="notifyBeforeHoursValidations"
              :validation-label="
                t('asset_change_log_time_value', {
                  value: tc(formData.archiveAssetChangeLogTimeUnit, 2),
                })
              "
            >
              <FlotoEstimatedTimePicker
                v-model="formData.archiveAssetChangeLogTime"
                v-model:time-unit="formData.archiveAssetChangeLogTimeUnit"
                :allowed-units="['days', 'months']"
                as-input
              />
            </FlotoFormItem>
          </MCol>
        </MRow>
        <FlotoFormItem :label="tc('excluded_condition', 2)">
          <QualificationList
            v-model="formData.qualifications"
            :module-name="Constants.ASSET_HARDWARE"
            :qualification-options="qualificationOptions"
          />
        </FlotoFormItem>
      </template>
    </MCol>
  </MRow>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
import QualificationList from '@components/qualification/qualification-list.vue'
import { getValidationRulesForDurationBefore } from '../helpers/utils'

defineOptions({ name: 'AssetChangeLogForm' })

const props = defineProps({
  formData: { type: Object, required: true },
  supportData: { type: Object, required: true },
})

const { t, tc } = useI18n()

const qualificationOptions = computed(() => {
  return (props.supportData || {}).qualifications || []
})

const notifyBeforeHoursValidations = computed(() => {
  return {
    nonzero: true,
    ...getValidationRulesForDurationBefore(props.formData.archiveAssetChangeLogTimeUnit),
  }
})
</script>
