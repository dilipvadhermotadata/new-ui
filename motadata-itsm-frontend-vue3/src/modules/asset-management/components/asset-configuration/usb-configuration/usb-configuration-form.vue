<template>
  <MRow :gutter="0">
    <MCol :lg="12" :sm="12" auto-size>
      <MRow>
        <MCol :size="12">
          <FlotoFormItem
            v-model="formData.name"
            :label="t('name')"
            :placeholder="t('name')"
            rules="required|short_text"
          />
        </MCol>
      </MRow>
      <MRow>
        <MCol :size="12">
          <FlotoFormItem
            id="usb-config-action-input"
            :label="t('usb_configuration_platform')"
            rules="required"
            v-model="formData.platform"
          >
            <MRadioGroup
              v-model="formData.platform"
              as-button
              :options="usbConfigurationPlatformOptionsList"
              :disabled="disabled"
              @change="handleUsbConfigurationPlatformChange"
            />
          </FlotoFormItem>
        </MCol>
      </MRow>
      <MRow>
        <MCol :size="12">
          <FlotoFormItem
            id="usb-config-type-input"
            :label="t('usb_configuration_type')"
            rules="required"
            v-model="formData.usbConfigType"
          >
            <UsbConfigurationTypePicker
              v-model="formData.usbConfigType"
              as-input
              :placeholder="disabled ? '---' : undefined"
              :options="usbConfigTypeOptions"
            />
          </FlotoFormItem>
        </MCol>
      </MRow>
      <MRow>
        <MCol :size="12">
          <FlotoFormItem
            id="usb-config-action-input"
            :label="t('usb_configuration_action')"
            rules="required"
            v-model="formData.usbConfigAction"
          >
            <MRadioGroup
              v-model="formData.usbConfigAction"
              as-button
              :options="usbConfigurationActionOptionsList"
              :disabled="disabled"
            />
          </FlotoFormItem>
        </MCol>
      </MRow>
      <MRow>
        <MCol :size="12">
          <FlotoFormItem
            id="config-applicable-on-input"
            :label="`${tc('config_applicable_on')}`"
            rules="required"
            v-model="formData.configApplicableOn"
          >
            <MRadioGroup
              v-model="formData.configApplicableOn"
              as-button
              :options="runAsUserTypeOptionsList()"
              :disabled="disabled"
            />
          </FlotoFormItem>
        </MCol>
      </MRow>
      <MRow>
        <MCol :size="12">
          <FlotoFormItem
            id="description-input"
            v-model="formData.description"
            :placeholder="t('description')"
            :label="t('description')"
            :rows="2"
            type="textarea"
          />
        </MCol>
      </MRow>
    </MCol>
  </MRow>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useI18n } from '@/composables/useI18n'
import UsbConfigurationTypePicker from '@/components/data-picker/usb-configuration-type-picker.vue'
import {
  usbConfigurationActionOptions,
  runAsUserTypeOptions,
  usbConfigurationPlatformOptions,
} from '../../../helpers/option-map.js'
import { getUsbConfigurationSupportedDataApi } from '../../../api/usb-configuration-api.js'

defineOptions({ name: 'UsbConfigurationForm' })

const { t, tc } = useI18n()

const props = defineProps({
  formData: { type: Object, required: true },
  resetForm: { type: Function, required: true },
  disabled: { type: Boolean, default: false },
})

const usbConfigurationActionOptionsList = usbConfigurationActionOptions()
const runAsUserTypeOptionsList = runAsUserTypeOptions
const usbConfigurationPlatformOptionsList = usbConfigurationPlatformOptions()
const usbConfigPlatformTypeSupportedData = ref({})
const usbConfigTypeOptions = ref([])

onMounted(() => {
  getUsbConfigurationSupportedDataApi().then((data) => {
    usbConfigPlatformTypeSupportedData.value = data
    handleUsbConfigurationPlatformChange(props.formData.platform)
  })
})

const handleUsbConfigurationPlatformChange = (changeOrEvent) => {
  const change = changeOrEvent?.target?.value ?? changeOrEvent
  props.resetForm({
    ...props.formData,
    usbConfigType: '',
  })
  usbConfigTypeOptions.value = (usbConfigPlatformTypeSupportedData.value[change] || []).map(
    (t_) => ({
      text: `${tc(t_)}`,
      key: t_,
    })
  )
}
</script>
