<template>
  <div>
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
        <FlotoFormItem id="user-import-config-enable" :label="__t('enabled')">
          <MSwitch :checked="formData.enabled" size="small" @change="formData.enabled = $event" />
        </FlotoFormItem>
      </MCol>
    </MRow>
    <MRow>
      <MCol :size="6">
        <FlotoFormItem
          id="sso-provider-id"
          :label="__t('sso_provider')"
          rules="required"
          v-model="formData.ssoProvider"
        >
          <FlotoDropdownPicker
            :model-value="formData.ssoProvider"
            as-input
            searchable
            :allow-clear="false"
            :options="ssoProviderOptions"
            @update:model-value="onChange"
          />
        </FlotoFormItem>
      </MCol>
      <MCol :size="6">
        <FlotoFormItem
          id="identity-provider-id"
          :label="tc('identity_provider')"
          rules="required"
          v-model="formData.ssoConfigId"
        >
          <SsoConfigPicker
            v-model="formData.ssoConfigId"
            as-input
            searchable
            :allow-clear="false"
          />
        </FlotoFormItem>
      </MCol>
    </MRow>
    <MRow>
      <MCol :size="6">
        <FlotoFormItem id="proxy-server-picker" :label="t('proxy_server')">
          <ProxyServerPicker
            v-model="formData.proxyConfigId"
            as-input
            searchable
            :placeholder="t('proxy_server')"
          />
        </FlotoFormItem>
      </MCol>
    </MRow>
    <MRow>
      <MCol :size="12">
        <MCheckbox
          id="block-missing-users"
          :checked="formData.blockUnFoundUser"
          @change="formData.blockUnFoundUser = $event"
        >
          {{ __t('block_missing_users') }}
        </MCheckbox>
      </MCol>
    </MRow>
    <MTab v-model:activeKey="currentTab">
      <MTabPane key="configuration" :tab="tc('configuration')" />
      <MTabPane
        v-if="formData.ssoProvider !== 'google_workspace' || formData.id"
        key="mapping"
        :tab="tc('mapping')"
      />
    </MTab>
    <div class="mx-4 min-h-0">
      <UserImportConfigTab v-if="currentTab === 'configuration'" :form-data="formData" />
      <UserImportMappingTab
        v-if="currentTab === 'mapping'"
        :form-data="formData"
        :supported-attributes="supportedAttributes"
        :sso-field-mapping-options="ssoFieldMappingOptions"
      />
    </div>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import SsoConfigPicker from '@/components/data-picker/sso-config-picker.vue'
import UserImportConfigTab from './user-import-config-tab.vue'
import UserImportMappingTab from './user-import-mapping-tab.vue'
import { getSsoUserImportSupportedMappingFieldsApi } from '../../api/user-import-api'
import { ssoProviderOption } from '@/modules/it-infrastructure/helpers/option-map.js'
import ProxyServerPicker from '@/components/data-picker/proxy-server-picker.vue'
import cloneDeep from 'lodash/cloneDeep'

defineOptions({ name: 'UserImportConfigForm' })

const props = defineProps({
  formData: { type: Object, required: true },
  resetForm: { type: Function, required: true },
})

const emit = defineEmits(['update-default-data'])

const { t, tc, __t } = useI18n()

const ssoProviderOptions = ssoProviderOption()
const currentTab = ref('configuration')
const supportedAttributes = ref([])
const ssoFieldMappingOptions = ref([])

function convertMappingData(data) {
  if (props.formData.ssoProvider === 'google_workspace') {
    return {
      supportedAttributes: data.defaultFieldMapping || [],
      ssoFieldMappingOptions: data.ssoFieldMappingOptions || [],
    }
  }
  return {
    supportedAttributes: data,
  }
}

function isAllMappingFieldsValid() {
  return supportedAttributes.value.every((attribute) => {
    const value = (props.formData.attributes || {})[attribute.key]
    if (!value) return true
    if (!ssoFieldMappingOptions.value || !ssoFieldMappingOptions.value.length) {
      return false
    }
    return ssoFieldMappingOptions.value.some((opt) => opt.key === value)
  })
}

function getSupportedMapping() {
  if (props.formData.ssoProvider) {
    const isGoogleWorkspace = props.formData.ssoProvider === 'google_workspace'
    getSsoUserImportSupportedMappingFieldsApi(
      props.formData.ssoProvider,
      isGoogleWorkspace,
      isGoogleWorkspace ? { id: props.formData.id } : {}
    ).then((data) => {
      const result = convertMappingData(data)
      supportedAttributes.value = result.supportedAttributes
      ssoFieldMappingOptions.value = result.ssoFieldMappingOptions || []
    })
  }
}

function onChange(value) {
  props.formData.ssoProvider = value
  const isGoogleWorkspace = value === 'google_workspace'
  getSsoUserImportSupportedMappingFieldsApi(
    props.formData.ssoProvider,
    isGoogleWorkspace,
    isGoogleWorkspace ? { id: props.formData.id } : {}
  ).then((data) => {
    const result = convertMappingData(data)
    supportedAttributes.value = result.supportedAttributes
    ssoFieldMappingOptions.value = result.ssoFieldMappingOptions || []
    const prepareData = {}
    result.supportedAttributes
      .filter((f) => f.defaultValue)
      .map((f) => {
        prepareData[f.key] = f.defaultValue
      })
    props.resetForm({
      name: props.formData.name,
      attributes: { ...prepareData },
      ssoProvider: props.formData.ssoProvider,
      enabled: props.formData.enabled,
      groupFilter: null,
      notificationEmail: [],
    })
  })
}

watch(
  () => props.formData.ssoProvider,
  () => {
    getSupportedMapping()
    if (props.formData.ssoProvider === 'google_workspace' && !props.formData.id) {
      currentTab.value = 'configuration'
    }
  },
  { immediate: true }
)

// created logic
emit('update-default-data', Object.freeze(cloneDeep(props.formData)))
getSupportedMapping()

defineExpose({ isAllMappingFieldsValid })
</script>
