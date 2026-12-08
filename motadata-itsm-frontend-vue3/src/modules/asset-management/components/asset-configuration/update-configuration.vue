<template>
  <FlotoDrawerForm
    width="60%"
    :open="show"
    @cancel="cancelAction"
    @submit="handleUpdateConfiguration"
  >
    <template #header>
      {{ tc('update_configuration') }}
    </template>
    <MRow>
      <MCol :size="6">
        <FlotoFormItem
          id="display-name-input"
          v-model="formData.displayName"
          :label="t('name')"
          :placeholder="t('name')"
          rules="required"
        />
      </MCol>
      <MCol :size="6">
        <FlotoFormItem
          id="deployment-policy-id-picker"
          :label="tc('deployment_policy')"
          rules="required"
          v-model="formData.deploymentPolicyId"
        >
          <DeploymentPolicyPicker v-model="formData.deploymentPolicyId" as-input />
        </FlotoFormItem>
      </MCol>
      <MCol :size="6">
        <FlotoFormItem id="install-after-time-picker" :label="`${t('install_after')}`">
          <FlotoDatePicker v-model="formData.installAfterTime" :min-date="Date.now()" show-time />
        </FlotoFormItem>
      </MCol>
      <MCol :size="6">
        <FlotoFormItem id="expire-time-picker" :label="`${t('expiry_date')}`">
          <FlotoDatePicker v-model="formData.expireTime" show-time :min-date="Date.now()" />
        </FlotoFormItem>
      </MCol>
      <MCol :size="6">
        <FlotoFormItem
          id="enable-retry-for-fail-switch"
          :label="`${t('retry_failed_configuration')}`"
        >
          <MSwitch v-model:checked="formData.enableRetryForFail" size="small" />
        </FlotoFormItem>
      </MCol>
      <MCol v-if="formData.enableRetryForFail" :size="6">
        <FlotoFormItem
          id="retry-count-input"
          v-model="formData.retryCount"
          rules="required|nonzero|max_value:5|min_value:1"
          type="number"
          :precision="0"
          :label="`${t('retry_count')}`"
        />
      </MCol>
      <MCol :size="6">
        <FlotoFormItem id="notified-technicians-picker" :label="tc('notify_to')">
          <FlotoTechnicianPicker
            v-model="formData.notifiedTechnicians"
            multiple
            mandatory-selection
            as-input
          />
        </FlotoFormItem>
      </MCol>
    </MRow>
    <template #actions="{ submit }">
      <MButton id="update-btn" :loading="updateProcessing" @click="submit">
        {{ t('update') }}
      </MButton>
      <MButton id="cancel-btn" variant="default" @click="cancelAction">
        {{ t('cancel') }}
      </MButton>
    </template>
  </FlotoDrawerForm>
</template>

<script setup>
import { ref, watch } from 'vue'
import CloneDeep from 'lodash/cloneDeep'
import { useI18n } from '@/composables/useI18n'
import DeploymentPolicyPicker from '@/components/data-picker/deployment-policy-picker.vue'
import { updateApi } from '@/modules/remote-deployment/remote-deployment-api'

defineOptions({ name: 'UpdateConfiguration' })

const { t, tc } = useI18n()

const props = defineProps({
  moduleName: { type: String, required: true },
  resource: { type: Object, default: undefined },
  show: { type: Boolean, required: true },
})

const emit = defineEmits(['update:show', 'refresh'])

const formData = ref({ ...(props.resource || {}) })
const updateProcessing = ref(false)

watch(
  () => props.resource,
  (val) => {
    formData.value = CloneDeep(val || {})
  },
  { immediate: true }
)

const cancelAction = () => {
  emit('update:show', false)
  formData.value = CloneDeep(props.resource || {})
}

const handleUpdateConfiguration = () => {
  updateProcessing.value = true
  return updateApi(
    {
      ...formData.value,
    },
    props.moduleName
  )
    .then(() => {
      emit('update:show', false)
      emit('refresh')
    })
    .finally(() => (updateProcessing.value = false))
}
</script>
