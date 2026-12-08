<template>
  <div class="flex flex-col flex-1 px-2">
    <MRow>
      <MCol :size="6">
        <FlotoFormItem
          id="name-input"
          v-model="formData.name"
          :placeholder="t('name')"
          rules="required|short_text"
          :label="t('name')"
        />
      </MCol>
      <MCol :size="12">
        <FlotoFormItem
          id="authentication-type-radio"
          v-model="formData.authenticationType"
          :label="__t('authentication_type')"
          rules="required"
        >
          <MRadioGroup
            v-model="formData.authenticationType"
            :options="authenticationTypeOptions"
            :disabled="Boolean(formData.id)"
          />
        </FlotoFormItem>
      </MCol>
      <MCol :size="6">
        <FlotoFormItem
          id="user-name-input"
          v-model="formData.userName"
          :placeholder="__t('username')"
          rules="required|short_text"
          :label="__t('username')"
        />
      </MCol>
      <MCol :size="6">
        <PasswordInput
          id="password-input"
          v-model="formData.password"
          :label="t('password')"
          vid="password"
          rules="required|short_text"
          :wrapper-col="{ xs: 5 }"
          :placeholder="t('password')"
        />
      </MCol>
      <MCol :size="6">
        <FlotoFormItem
          id="db-name-input"
          v-model="formData.dbName"
          :placeholder="__t('database_name')"
          :label="__t('database_name')"
          rules="required|short_text"
        />
      </MCol>
      <MCol :size="6">
        <FlotoFormItem
          id="port-input"
          v-model="formData.port"
          type="number"
          :precision="0"
          :placeholder="__t('port')"
          :label="__t('port')"
          rules="required|numeric"
        />
      </MCol>
      <MCol :size="6">
        <FlotoFormItem
          id="host-name-input"
          v-model="formData.hostName"
          :placeholder="__t('host_name')"
          rules="required|short_text"
          :label="__t('host_name')"
        />
      </MCol>
      <MCol :size="6">
        <FlotoFormItem
          id="domain-name-input"
          v-model="formData.domainName"
          :placeholder="__t('domain_name')"
          :rules="sccmScanRules"
          :label="__t('domain_name')"
          :disabled="formData.authenticationType === 'sql_server_authentication'"
        />
      </MCol>
      <MCol :size="12">
        <FlotoFormItem
          id="description-input"
          v-model="formData.description"
          :placeholder="t('description')"
          rules="description"
          :label="t('description')"
          type="textarea"
          :rows="5"
        />
      </MCol>
      <MCol :size="6">
        <FlotoFormItem id="location-picker" :label="tc('location')">
          <FlotoLocationPicker
            v-model="formData.location"
            :placeholder="tc('location')"
            class="w-full"
          />
        </FlotoFormItem>
      </MCol>
      <MCol :size="6">
        <FlotoFormItem id="department-picker" :label="__t('department')">
          <FlotoDepartmentPicker v-model="formData.department" as-input />
        </FlotoFormItem>
      </MCol>
      <MCol :size="12">
        <div :style="{ position: 'relative' }">
          <FlotoFormItem
            id="poller-ids-picker"
            v-model="formData.pollerId"
            :label="tc('poller')"
            :rules="{
              required: isSaasApplication,
              nonzero: isSaasApplication,
            }"
          >
            <PollerConfigPicker
              v-model="formData.pollerId"
              as-input
              @change="handleChange({ pollerId: $event })"
            />
          </FlotoFormItem>
        </div>
      </MCol>
      <MCol v-if="enableMsp" :size="6">
        <FlotoFormItem id="company-picker" :label="tc('company')">
          <CompanyPicker v-model="formData.companyId" as-input />
        </FlotoFormItem>
      </MCol>
    </MRow>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useLicenseComputed } from '@/state/license/helpers'
import { useMspConfigComputed } from '@/state/msp-config/helpers'
import PasswordInput from '@/components/password-input.vue'
import PollerConfigPicker from '@/components/data-picker/poller-config-picker.vue'
import CompanyPicker from '@/components/data-picker/company-picker.vue'

defineOptions({ name: 'SCCMScanForm' })

const { t, tc, __t } = useI18n()
const { isSaasApplication } = useLicenseComputed()
const { enableMsp } = useMspConfigComputed()

const props = defineProps({
  formData: { type: Object, required: true },
})

const emit = defineEmits(['change'])

const authenticationTypeOptions = [
  {
    text: __t('sql_server_authentication'),
    value: 'sql_server_authentication',
  },
  {
    text: __t('windows_authentication'),
    value: 'windows_authentication',
  },
]

const sccmScanRules = computed(() => {
  return {
    required: props.formData.authenticationType === 'windows_authentication',
  }
})

const handleChange = (change) => {
  emit('change', change)
}
</script>
