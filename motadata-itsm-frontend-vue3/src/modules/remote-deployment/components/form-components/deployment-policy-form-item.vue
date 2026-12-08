<template>
  <FlotoFormItem
    rules="required"
    v-model="deploymentPolicyId"
    :validation-label="tc('deployment_policy')"
  >
    <template #label>
      <div class="!flex flex-row justify-between items-center w-full mb-1">
        <span>
          <label class="text-light">{{ tc('deployment_policy') }}</label>
          <span class="required-form-item mt-1" />
        </span>
        <a v-if="deploymentPolicyId" class="ml-2 font-normal" @click="trigger">
          <span> {{ t('view_details') }} </span>
        </a>
      </div>
    </template>
    <DeploymentPolicyPicker v-model="deploymentPolicyId" as-input />
    <FlotoDrawerForm ref="drawer" :open="isDrawerOpen" @cancel="cancelAction">
      <template v-slot:header>
        {{ t('view_deployment_policy') }}
      </template>
      <DeploymentPolicyForm :form-data="fromData" disabled :reset-form="(e) => e" />
      <template v-slot:actions="{ hide }">
        <MButton variant="default" class="ml-2" @click="hide">
          {{ t('done') }}
        </MButton>
      </template>
    </FlotoDrawerForm>
  </FlotoFormItem>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { readDeploymentPoliciesApi } from '@modules/patch-management/api/deployment-policy-api'
import DeploymentPolicyForm from '@/modules/patch-management/views/deployment-policy-configuration/deployment-policy-form.vue'
import DeploymentPolicyPicker from '@components/data-picker/deployment-policy-picker.vue'

defineOptions({ name: 'DeploymentPolicyFormItem', inheritAttrs: false })

const { t, tc } = useI18n()

const props = defineProps({
  modelValue: { type: [Number, Object, String], default: undefined },
})

const emit = defineEmits(['update:modelValue'])

const fromData = ref({})
const isDrawerOpen = ref(false)

const deploymentPolicyId = computed({
  get() {
    return props.modelValue
  },
  set(value) {
    emit('update:modelValue', value)
  },
})

const trigger = () => {
  readDeploymentPoliciesApi({ id: deploymentPolicyId.value }).then((data) => {
    fromData.value = data
    isDrawerOpen.value = true
  })
}

const cancelAction = () => {
  isDrawerOpen.value = false
}
</script>
