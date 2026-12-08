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
      <MCol :size="6">
        <FlotoFormItem
          id="domain-controller-name-input"
          v-model="formData.domainControllerName"
          :placeholder="__t('domain_controller_name')"
          rules="required|short_text"
          :label="__t('domain_controller_name')"
      /></MCol>
      <MCol :size="6">
        <FlotoFormItem
          id="domain-name-input"
          v-model="formData.domainName"
          :placeholder="__t('domain_name')"
          rules="required|short_text"
          :label="__t('domain_name')"
        />
      </MCol>
      <MCol :size="6">
        <FlotoFormItem
          id="ou-input"
          v-model="formData.ou"
          :placeholder="__t('ou')"
          :label="__t('ou')"
        />
      </MCol>
      <MCol :size="6">
        <FlotoFormItem
          id="username-input"
          v-model="formData.userName"
          :placeholder="__t('username')"
          rules="required|short_text"
          :label="__t('username')"
      /></MCol>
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
      <MCol v-if="enableMsp" :size="6">
        <FlotoFormItem id="company-picker" :label="tc('company')">
          <CompanyPicker v-model="formData.companyId" as-input />
        </FlotoFormItem>
      </MCol>

      <!-- For location -->
      <MCol :size="12">
        <FlotoFormItem
          id="locationToggle-input"
          :label="__tc('map_location_from_ldap')"
          :placeholder="__tc('map_location_from_ldap')"
        >
          <MSwitch v-model="formData.locationToggle" size="small" />
        </FlotoFormItem>
      </MCol>
      <MCol :size="6">
        <FlotoFormItem
          v-if="formData.locationToggle"
          id="locationFieldAD-input"
          v-model="formData.locationFieldAD"
          :label="t('ldap_location_field')"
          :placeholder="t('ldap_location_field')"
        />
        <FlotoFormItem
          v-else
          id="location-picker"
          :label="tc('location')"
          :placeholder="tc('location')"
        >
          <FlotoLocationPicker
            v-model="formData.location"
            :placeholder="tc('location')"
            class="w-full"
            as-input
          />
        </FlotoFormItem>
      </MCol>
      <MCol v-if="formData.locationToggle" :size="6">
        <FlotoFormItem
          id="createlocation-input"
          :label="t('create_location')"
          :placeholder="t('create_location')"
        >
          <MSwitch v-model="formData.createlocation" size="small" />
        </FlotoFormItem>
      </MCol>

      <!-- For Department -->
      <MCol :size="12">
        <FlotoFormItem
          id="departmentToggle-input"
          :label="__tc('map_department_from_ldap')"
          :placeholder="__tc('map_department_from_ldap')"
        >
          <MSwitch v-model="formData.departmentToggle" size="small" />
        </FlotoFormItem>
      </MCol>
      <MCol :size="6">
        <FlotoFormItem
          v-if="formData.departmentToggle"
          id="department-input"
          v-model="formData.departmentFieldAD"
          :label="t('ldap_department_field')"
          :placeholder="t('ldap_department_field')"
        />
        <FlotoFormItem
          v-else
          id="department-picker"
          :label="tc('department')"
          :placeholder="tc('department')"
        >
          <FlotoDepartmentPicker v-model="formData.department" as-input />
        </FlotoFormItem>
      </MCol>
      <MCol v-if="formData.departmentToggle" :size="6">
        <FlotoFormItem
          id="createdepartment-input"
          :label="t('create_department')"
          :placeholder="t('create_department')"
        >
          <MSwitch v-model="formData.createdepartment" size="small" />
        </FlotoFormItem>
      </MCol>

      <!-- For Requester -->
      <MCol :size="12">
        <FlotoFormItem
          id="usedbyToggle-input"
          :label="__tc('map_usedby_from_ldap')"
          :placeholder="__tc('map_usedby_from_ldap')"
        >
          <MSwitch v-model="formData.usedbyToggle" size="small" />
        </FlotoFormItem>
      </MCol>
      <MCol :size="6">
        <FlotoFormItem
          v-if="formData.usedbyToggle"
          id="usedByFieldAD-input"
          v-model="formData.usedByFieldAD"
          :label="t('ldap_used_by_field')"
          :placeholder="t('ldap_used_by_field')"
        />
        <FlotoFormItem
          v-else
          id="usedBy-picker"
          :label="tc('used_by')"
          :placeholder="tc('used_by')"
        >
          <FlotoRequesterPicker v-model="formData.usedBy" as-input />
        </FlotoFormItem>
      </MCol>
      <MCol v-if="formData.usedbyToggle" :size="6">
        <FlotoFormItem
          id="createusedby-input"
          :label="t('create_used_by')"
          :placeholder="t('create_used_by')"
        >
          <MSwitch v-model="formData.createusedby" size="small" />
        </FlotoFormItem>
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
    </MRow>
    <MRow :size="12">
      <MCol>
        <CommaSeparatedIpAddress
          id="exclude-ip-list-in-scan-input"
          v-model="formData.excludeIpListInScan"
          :label="__t('exclude_ips')"
          :placeholder="__t('comma_separated_ip_palaceholder')"
        />
      </MCol>
    </MRow>
    <MRow>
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
    </MRow>
    <MRow>
      <MCol>
        <div class="flex flex-1 justify-end">
          <span class="ml-1 action-menu-text"> {{ __t('dns_configuration_required_note') }}</span>
        </div>
      </MCol>
    </MRow>
  </div>
</template>

<script setup>
import { watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useLicenseComputed } from '@/state/license/helpers'
import { useMspConfigComputed } from '@/state/msp-config/helpers'
import CommaSeparatedIpAddress from '@/components/comma-separated-ip-address.vue'
import PasswordInput from '@/components/password-input.vue'
import PollerConfigPicker from '@/components/data-picker/poller-config-picker.vue'
import CompanyPicker from '@/components/data-picker/company-picker.vue'

defineOptions({ name: 'DomainScanForm' })

const { t, tc, __t, __tc } = useI18n()
const { enableMsp } = useMspConfigComputed()
const { isSaasApplication } = useLicenseComputed()

const props = defineProps({
  formData: { type: Object, required: true },
  resetForm: { type: Function, required: true },
})

const emit = defineEmits(['change'])

watch(
  () => props.formData.departmentToggle,
  (newValue) => {
    if (newValue === false) {
      props.resetForm({
        ...props.formData,
        createdepartment: false,
        departmentFieldAD: '',
      })
    }
  }
)

watch(
  () => props.formData.locationToggle,
  (newValue) => {
    if (newValue === false) {
      props.resetForm({
        ...props.formData,
        createlocation: false,
        locationFieldAD: '',
      })
    }
  }
)

watch(
  () => props.formData.usedbyToggle,
  (newValue) => {
    if (newValue === false) {
      props.resetForm({
        ...props.formData,
        createusedby: false,
        usedByFieldAD: '',
      })
    }
  }
)

const handleChange = (change) => {
  emit('change', change)
}
</script>
