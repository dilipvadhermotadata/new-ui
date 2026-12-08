<template>
  <MPopover
    ref="mPopoverRef"
    trigger="click"
    :placement="placement"
    :overlay-style="{ width: '350px' }"
    overlay-class-name="form-overlay"
    @hide="hide"
  >
    <template #trigger>
      <a>
        <MIcon name="cog" size="lg" class="mr-2 text-primary" />
      </a>
    </template>
    <template #content>
      <h6>{{ t('add_auto_uninstallation_policy') }}</h6>
      <MDivider />
      <FlotoForm @submit="handleFormSubmit">
        <FlotoFormItem
          id="enable-auto-uninstalltion-software"
          :placeholder="tc('automatic_uninstallation')"
          :label="tc('automatic_uninstallation')"
        >
          <MSwitch v-model="formData.enableAutoUnistalltionSoftware" size="small" />
        </FlotoFormItem>
        <FlotoFormItem
          id="auto-uninstalltion-days-input"
          :rules="softwareAutoUnistallTimeValidations"
          :label="__t('uninstall_software_after')"
          v-model="formData.softwareAutoUnistallTime"
        >
          <FlotoEstimatedTimePicker
            v-model="formData.softwareAutoUnistallTime"
            :allowed-units="['hours', 'minutes', 'days']"
            v-model:time-unit="formData.softwareAutoUnistallTimeUnit"
            style="max-width: 250px"
            as-input
          />
        </FlotoFormItem>
        <template #submit>
          <MDivider class="mt-0" />
          <div class="text-right">
            <MButton id="update-btn" variant="primary" rounded type="submit">
              {{ t('update') }}
            </MButton>
            <MButton id="cancel-btn" variant="default" rounded @click="hide">
              {{ t('cancel') }}
            </MButton>
          </div>
        </template>
      </FlotoForm>
    </template>
  </MPopover>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useI18n } from '@/composables/useI18n'
import {
  getTenantPrefrencesApi,
  updateTenantPrefrencesApi,
} from '@/modules/organization/tenant-prefrences-api'

defineOptions({ name: 'AutoUninstallationPolicySetting' })

const props = defineProps({
  placement: {
    type: String,
    default: 'bottomLeft',
  },
})

const { t, tc, __t } = useI18n()

const mPopoverRef = ref(null)
const formData = ref({})
const defaultData = ref({})

const softwareAutoUnistallTimeValidations = computed(() => {
  const validations = {
    nonzero: true,
    ...getValidationRulesForSoftwareAutoUnistallTime(formData.value.softwareAutoUnistallTimeUnit),
  }
  return validations
})

onMounted(() => {
  getTenantData()
})

function getValidationRulesForSoftwareAutoUnistallTime(unit) {
  switch (unit) {
    case 'minutes':
      return { min_value: 30, max_value: 14400 }
    case 'hours':
      return { min_value: 1, max_value: 240 }
    case 'days':
      return { min_value: 1, max_value: 10 }
  }
  return {}
}

function getTenantData() {
  return getTenantPrefrencesApi().then((data) => {
    formData.value = data
    defaultData.value = Object.assign({}, data)
  })
}

function handleFormSubmit() {
  return updateTenantPrefrencesApi(formData.value, 'auto_uninstallation_policy').then((data) => {
    formData.value = data
    defaultData.value = Object.assign({}, data)
    hide()
  })
}

function hide() {
  mPopoverRef.value && mPopoverRef.value.hide()
  formData.value = Object.assign({}, defaultData.value)
}
</script>
