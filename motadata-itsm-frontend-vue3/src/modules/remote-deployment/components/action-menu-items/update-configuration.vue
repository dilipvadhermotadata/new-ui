<template>
  <FlotoDrawerForm
    width="60%"
    :open="show"
    @cancel="cancelAction"
    @submit="handleUpdateConfiguration"
  >
    <template #header>
      {{ t('update_configuration') }}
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
        <FlotoFormItem
          id="install-after-time-picker"
          :label="`${t('install_after')}`"
          v-model="formData.installAfterTime"
        >
          <FlotoDatePicker
            v-model="formData.installAfterTime"
            :min-date="Moment().valueOf()"
            show-time
          />
        </FlotoFormItem>
      </MCol>
      <MCol :size="6">
        <FlotoFormItem
          id="expire-time-picker"
          :label="`${t('expiry_date')}`"
          v-model="formData.expireTime"
        >
          <FlotoDatePicker v-model="formData.expireTime" show-time :min-date="Moment().valueOf()" />
        </FlotoFormItem>
      </MCol>
      <MCol :size="6">
        <FlotoFormItem
          id="enable-retry-for-fail-switch"
          :label="`${t('retry_failed_configuration')}`"
          v-model:checked="formData.enableRetryForFail"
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
        <FlotoFormItem
          id="notified-technicians-picker"
          :label="tc('notify_to')"
          v-model="formData.notifiedTechnicians"
        >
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
      <MButton id="update-btn" :loading="updateConfiguration" @click="submit">
        {{ t('update') }}
      </MButton>
      <MButton id="cancel-btn" variant="default" @click="cancelAction">
        {{ t('cancel') }}
      </MButton>
    </template>
  </FlotoDrawerForm>
</template>

<script setup>
import Moment from 'moment'
import cloneDeep from 'lodash/cloneDeep'
import { ref, watch, computed } from 'vue'
import DeploymentPolicyPicker from '@/components/data-picker/deployment-policy-picker.vue'
import { useI18n } from '@/composables/useI18n'
import { updateApi } from '@/modules/remote-deployment/remote-deployment-api'

const props = defineProps({
  moduleName: { type: String, required: true },
  resource: { type: Object, default: undefined },
  show: { type: Boolean, required: true },
})

const emit = defineEmits(['update:show', 'refresh'])

const { t, tc, __t } = useI18n()

const updateConfiguration = ref(false)
const formData = ref({ ...(props.resource || {}) })

watch(
  () => props.resource,
  (val) => {
    formData.value = cloneDeep(val || {})
  },
  { immediate: true }
)

function cancelAction() {
  emit('update:show', false)
  formData.value = cloneDeep(props.resource || {})
}

function handleUpdateConfiguration() {
  updateConfiguration.value = true
  return updateApi(
    {
      ...formData.value,
    },
    props.moduleName
  )
    .then((data) => {
      emit('update:show', false)
      emit('refresh')
    })
    .finally(() => (updateConfiguration.value = false))
}

// expose for template
const MomentRef = computed(() => Moment)
const MomentFn = Moment
// keep API compatibility in template usage
const MomentProxy = () => MomentFn
// use directly as in template
// eslint-disable-next-line no-unused-vars
</script>
