<template>
  <FlotoForm ref="formRef" @submit="handleSubmit">
    <MRow :gutter="0">
      <MCol :size="12">
        <MRow :gutter="0" class="flex-1">
          <MCol :size="6">
            <MRow :gutter="0">
              <MCol class="mx-2">
                <FlotoFormItem
                  id="display-name-input"
                  v-model="formData.name"
                  :label="t('name')"
                  :placeholder="t('name')"
                  rules="required|short_text"
                />
              </MCol>
            </MRow>
          </MCol>
          <MCol :size="12">
            <MRow :gutter="0">
              <MCol class="mx-2">
                <FlotoFormItem
                  id="description-input"
                  v-model="formData.description"
                  vid="maindescription"
                  :label="t('description')"
                  rules="description"
                  :rows="2"
                  :placeholder="t('description_instruction')"
                  type="textarea"
                />
              </MCol>
            </MRow>
          </MCol>
          <MCol :size="6">
            <MRow :gutter="0">
              <MCol class="mx-2">
                <FlotoFormItem
                  id="type-picker"
                  v-model="formData.syncFor"
                  rules="required"
                  :label="t('applicable_module')"
                >
                  <FlotoDropdownPicker
                    v-model="formData.syncFor"
                    :options="applicableModuleOptions"
                    :allow-clear="false"
                    as-input
                    :disabled="!!formData.id"
                  />
                </FlotoFormItem>
              </MCol>
            </MRow>
          </MCol>
          <MCol :size="6">
            <MRow :gutter="0">
              <MCol class="mx-2">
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
          </MCol>
          <MCol v-if="formData.syncFor" :size="12">
            <MRow :gutter="0">
              <MCol class="mx-2">
                <FlotoFormItem :label="tc('condition')">
                  <QualificationList
                    ref="qualificationList"
                    :module-name="formData.syncFor === 'cmdb' ? constants.CMDB : 'asset'"
                    :model-value="formData.qualifications.groups"
                    :operators="formData.qualifications.operators"
                    :qualification-options="qualificationOptions"
                    :available-asset-type="availableAssetType"
                    :available-ci-type="['Hardware']"
                  />
                </FlotoFormItem>
              </MCol>
            </MRow>
          </MCol>
        </MRow>
      </MCol>
    </MRow>
    <MDivider />
    <MRow :gutter="0">
      <MCol :size="12">
        <MRow :gutter="0" class="flex-1">
          <MCol :size="6">
            <MRow :gutter="0">
              <MCol class="mx-2">
                <FlotoFormItem
                  id="api-vendor"
                  v-model="formData.apiVendor"
                  :label="t('api_vendor')"
                  rules="required"
                >
                  <FlotoDropdownPicker
                    v-model="formData.apiVendor"
                    :options="apiVendorOptions"
                    as-input
                  />
                </FlotoFormItem>
              </MCol>
            </MRow>
          </MCol>
        </MRow>
        <MRow :gutter="0">
          <MCol :size="6">
            <MRow :gutter="0">
              <MCol class="mx-2">
                <FlotoFormItem
                  id="client-id"
                  v-model="formData.clientId"
                  :label="t('client_id')"
                  :placeholder="t('client_id')"
                  rules="required"
                />
              </MCol>
            </MRow>
          </MCol>
          <MCol :size="6">
            <MRow :gutter="0">
              <MCol class="mx-2">
                <FlotoFormItem
                  id="client-secret"
                  v-model="formData.clientSecret"
                  :label="t('client_secret')"
                  :placeholder="t('client_secret')"
                  rules="required"
                />
              </MCol>
            </MRow>
          </MCol>
        </MRow>
        <MRow :gutter="0">
          <MCol :size="6">
            <MRow :gutter="0">
              <MCol class="mx-2">
                <MButton
                  id="test-connection-btn"
                  :loading="testConnectionProcessing"
                  variant="primary"
                  outline
                  @click="handleTestConnection"
                >
                  {{ t('test_connection') }}
                </MButton>
              </MCol>
            </MRow>
          </MCol>
        </MRow>
      </MCol>
    </MRow>
    <template #submit>
      <span />
    </template>
  </FlotoForm>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import constants from '@/constants'
import { useLicenseStore } from '@/state/license/licenseStore'
import ProxyServerPicker from '@/components/data-picker/proxy-server-picker.vue'
import QualificationList from '@/components/qualification/qualification-list.vue'
import { getAssetTypeSystemName } from '@/modules/asset/helpers/asset-type'
import { testWarrantySyncConnectionApi } from '../api/warranty-sync-api'
import { getEncryptedPassword } from '@/utils/password'

defineOptions({
  name: 'WarrantySyncForm',
})

const props = defineProps({
  defaultValue: { type: Object, required: true },
  supportData: { type: Object, required: true },
  processing: { type: Boolean, default: false },
  backRoute: { type: Object, required: true },
})

const emit = defineEmits(['submit', 'applicable-module-change'])

const { t, tc } = useI18n()
const licenseStore = useLicenseStore()

const formRef = ref(null)
const qualificationList = ref(null)
const formData = ref({ ...props.defaultValue })
const testConnectionProcessing = ref(false)

const apiVendorOptions = [{ text: tc('dell'), key: 'dell' }]

const hasAssetModule = computed(() => {
  return licenseStore.availableModules.indexOf(constants.ASSET) >= 0
})

const hasCmdbModule = computed(() => {
  return licenseStore.availableModules.indexOf(constants.CMDB) >= 0
})

const applicableModuleOptions = computed(() => {
  return [
    ...(hasAssetModule.value ? [{ text: tc('asset_hardware'), key: 'asset_hardware' }] : []),
    ...(hasCmdbModule.value ? [{ text: tc('cmdb'), key: 'cmdb' }] : []),
  ]
})

const qualificationOptions = computed(() => {
  return props.supportData.qualifications || []
})

const availableAssetType = computed(() => {
  return getAssetTypeSystemName[constants.ASSET_HARDWARE]
})

watch(
  () => props.defaultValue,
  (newVal) => {
    formData.value = { ...newVal }
  },
  { deep: true }
)

watch(
  () => formData.value.syncFor,
  (newVal, oldVal) => {
    if (oldVal && newVal !== oldVal) {
      formData.value.qualifications = {
        groups: [],
        operators: [],
      }
    }
    emit('applicable-module-change', newVal)
  }
)

const handleSubmit = () => {
  const data = {
    ...formData.value,
    qualifications: qualificationList.value?.collectQualifications(),
  }
  emit('submit', data)
}

const submit = () => {
  formRef.value?.submit()
}

const handleTestConnection = () => {
  testConnectionProcessing.value = true
  testWarrantySyncConnectionApi({
    apiVendor: formData.value.apiVendor,
    clientId: getEncryptedPassword(formData.value.clientId),
    clientSecret: getEncryptedPassword(formData.value.clientSecret),
  }).finally(() => {
    testConnectionProcessing.value = false
  })
}

defineExpose({ submit })
</script>
