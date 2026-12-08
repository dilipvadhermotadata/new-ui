<template>
  <FlotoCrudContainer
    ref="list"
    :fetch-fn="getAuditItems"
    :scrollable="false"
    :resource-name="$t('audit_trail')"
    :as-table="true"
  >
    <template #add-controls="{ refreshList, items }">
      <MRow class="items-center" :gutter="0">
        <div class="flex flex-1 items-center">
          <FlotoForm ref="formRef" class="flex items-center" @submit="refreshList">
            <MCol auto-size class="pr-2">
              <FlotoFormItem
                id="from-picker"
                v-model="startDate"
                :label="$t('from')"
                :rules="{
                  // eslint-disable-next-line
                  max_date: endDate,
                }"
              >
                <FlotoDatePicker v-model="startDate" :allow-clear="false" :max-date="endDate" />
              </FlotoFormItem>
            </MCol>
            <MCol auto-size class="px-2">
              <FlotoFormItem
                id="to-picker"
                v-model="endDate"
                :rules="{
                  // eslint-disable-next-line
                  min_date: startDate,
                }"
                :label="$t('to')"
              >
                <FlotoDatePicker v-model="endDate" :allow-clear="false" :min-date="startDate" />
              </FlotoFormItem>
            </MCol>
            <template #submit>
              <span />
            </template>
          </FlotoForm>

          <MButton id="search-btn" class="mt-2 ml-3" @click="submitForm">
            {{ t('search') }}
          </MButton>
        </div>
        <MCol class="text-right">
          <ExportButton
            v-if="(items || []).length > 0"
            :button-text="$t('download')"
            class="mx-1"
            :header="`${$t('download')}`"
            :file-name="`${$tc('asset_geolocation')}`"
            :options="[
              { text: $t('pdf'), value: 'pdf' },
              { text: $t('excel'), value: 'excel' },
              { text: $t('csv'), value: 'csv' },
            ]"
            :default-data="{ exportFormat: 'pdf' }"
            :download-fn="handleDownload"
          >
            <template #trigger>
              <MTooltip>
                <template #trigger>
                  <MButton shape="circle" variant="neutral-lighter" :shadow="false">
                    <MIcon name="download" />
                  </MButton>
                </template>
                {{ tc('download') }}
              </MTooltip>
            </template>
          </ExportButton>
        </MCol>
        <MDivider />
      </MRow>
    </template>
    <template #list-items="{ items }">
      <div>
        <MRow>
          <MCol class="my-2">
            <MTimeline mode="left" class="pl-2">
              <Audit
                v-for="timeline in items"
                :key="timeline.id"
                :parent-id="resourceId"
                icon="map-marker-alt"
                module-name="asset_geo_location_history"
                v-bind="timeline"
              />
            </MTimeline>
          </MCol>
        </MRow>
      </div>
    </template>
  </FlotoCrudContainer>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'
import { ref, computed, getCurrentInstance } from 'vue'
import Moment from 'moment'
import Audit from '@components/audit/audit.vue'
import ExportButton from '@modules/reports/components/export-button.vue'
import { getGeolocationHistory } from '../asset-api'
import { downloadApi } from '@src/modules/reports/reports-api'
import Pick from 'lodash/pick'
import { getEncryptedPassword } from '@utils/password'
import { usePreferenceComputed } from '@/state/preference/helpers'
import constants from '@/constants'
const { t, tc } = useI18n()

defineOptions({
  name: 'GeolocationHistory',
})

// Props
const props = defineProps({
  moduleName: { type: String, required: true },
  disabled: { type: Boolean, default: false },
  resourceId: { type: Number, default: undefined },
})

// Get current instance
const instance = getCurrentInstance()
// Composables
const preferenceComputed = usePreferenceComputed()

// Template refs
const formRef = ref(null)
const list = ref(null)

// Reactive data
const searchLoading = ref(false)
const startDate = ref(Moment().subtract(6, 'months').startOf('day').unix() * 1000)
const endDate = ref(Moment().endOf('day').unix() * 1000)

// Computed properties
const attachmentPassword = computed(() => {
  return preferenceComputed.attachmentPassword?.value
})

// Methods
const submitForm = () => {
  if (searchLoading.value) {
    return
  }
  formRef.value?.submit()
}

const getAuditItems = (limit, offset) => {
  searchLoading.value = true
  const dataFilter = {
    startDate: startDate.value,
    endDate: endDate.value,
  }
  return getGeolocationHistory(props.resourceId, dataFilter, limit, offset).finally(
    () => (searchLoading.value = false)
  )
}

const getAvailableAttachmentPassword = (data) => {
  const availableAttachmentPassword = data.protectedPassword
    ? getEncryptedPassword(data.protectedPassword)
    : getEncryptedPassword(attachmentPassword.value)
  return data.enabled ? availableAttachmentPassword : ''
}

const handleDownload = (data) => {
  const requestData = {}
  requestData.model = 'asset_geo_location_history'
  requestData.exportFormat = data.exportFormat
  requestData.attachmentPassword = getAvailableAttachmentPassword(data)
  requestData.auditExportDataRest = {
    refModel: constants?.ASSET_HARDWARE,
    refId: props.resourceId,
    startDate: startDate.value,
    endDate: endDate.value,
  }
  return downloadApi(constants?.ASSET_HARDWARE, requestData)
}

const refresh = () => {
  list.value?.refresh()
}

// Export methods that might be used by parent
defineExpose({
  refresh,
})
</script>
