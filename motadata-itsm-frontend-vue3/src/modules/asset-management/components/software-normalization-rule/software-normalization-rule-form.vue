<template>
  <MRow :gutter="0">
    <MCol :lg="12" :sm="12" auto-size>
      <MRow :gutter="0">
        <MCol :size="6">
          <FlotoFormItem
            id="name-input"
            v-model="formData.name"
            :disabled="disabled"
            :placeholder="t('name')"
            rules="required|short_text"
            :label="t('name')"
          />
        </MCol>
      </MRow>
      <FlotoFormItem
        id="description-input"
        v-model="formData.description"
        :rows="3"
        rules="description"
        :label="t('description')"
        :placeholder="t('description_instruction')"
        type="textarea"
      />
      <MRow :gutter="0">
        <MCol class="pr-2">
          <FlotoFormItem id="rule-type-radio" :label="t('rule_type')">
            <MRadioGroup
              v-model="formData.ruleType"
              as-button
              :disabled="Boolean(formData.id)"
              :options="ruleTypeOptions"
            />
          </FlotoFormItem>
        </MCol>
      </MRow>
      <MRow :gutter="0">
        <MCol class="pr-2">
          <FlotoFormItem id="run-on-next-job-switch">
            <template #label>
              <div class="!flex items-center">
                <label class="mb-1 text-light">{{ tc('include_in_next_run') }}</label>
                <MTooltip>
                  <template #trigger>
                    <MIcon class="!text-primary mx-2 !mb-1" name="info-circle" size="lg" />
                  </template>
                  {{ t('include_in_next_run_help') }}
                </MTooltip>
              </div>
            </template>
            <MSwitch :checked="formData.runOnNextJob" @change="formData.runOnNextJob = $event">
              <template #checked>
                {{ t('yes') }}
              </template>
              <template #unchecked>
                {{ t('no') }}
              </template>
            </MSwitch>
          </FlotoFormItem>
        </MCol>
      </MRow>
      <FlotoFormItem :label="tc('condition', 2)">
        <FlotoContentLoader :loading="loading">
          <QualificationList
            ref="qualificationListRef"
            v-model="formData.qualifications"
            :module-name="Constants.ASSET"
            :operators="formData.qualifications.operators"
            :qualification-options="qualificationOptions"
          />
        </FlotoContentLoader>
      </FlotoFormItem>
      <MDivider />
      <FlotoFormItem :label="tc('action')">
        <FlotoContentLoader :loading="loading">
          <ActionList
            v-model="formData.actions"
            :module-name="Constants.ASSET"
            :action-options="actionOptions"
            :available-asset-type="getAssetTypeSystemName[Constants.ASSET_SOFTWARE]"
            :excluded-children-asset-type="getAssetTypeSystemName.os"
            :max-allowed-action="formData.ruleType === 'software_suite' ? 1 : undefined"
          />
        </FlotoContentLoader>
      </FlotoFormItem>
    </MCol>
  </MRow>
</template>

<script setup>
import { ref, computed, watch, nextTick } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Constants from '@/constants'
import { getAssetTypeSystemName } from '@/modules/asset/helpers/asset-type'
import ActionList from '@/components/action/action-list.vue'
import QualificationList from '@/components/qualification/qualification-list.vue'
import { getSupportDataApi } from '../../api/software-normalization-rule-api'
import { normalizationRuleTypeOptions } from '../../helpers/option-map'

defineOptions({ name: 'SoftwareNormalizationRuleForm' })

const props = defineProps({
  formData: { type: Object, required: true },
  resetForm: { type: Function, required: true },
  disabled: { type: Boolean, default: false },
})

const { t, tc } = useI18n()

const ruleTypeOptions = normalizationRuleTypeOptions()
const loading = ref(false)
const supportData = ref({})

const qualificationOptions = computed(() => {
  return supportData.value.qualifications || []
})

const actionOptions = computed(() => {
  return supportData.value.actions || []
})

watch(
  () => props.formData.ruleType,
  () => {
    if (!props.formData.id) {
      props.resetForm({
        ...props.formData,
        qualifications: { groups: [], operators: [] },
        actions: [],
      })
    }
    nextTick(() => {
      getSupportData()
    })
  },
  { immediate: true }
)

function getSupportData() {
  loading.value = true
  getSupportDataApi(props.formData.ruleType)
    .then((data) => {
      supportData.value = Object.freeze(data)
      loading.value = false
    })
    .finally(() => (loading.value = false))
}
</script>
