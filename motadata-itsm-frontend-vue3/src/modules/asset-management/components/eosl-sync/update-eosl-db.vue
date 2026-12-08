<template>
  <FlotoContentLoader :loading="false">
    <FlotoPageHeader use-divider :use-padding="false">
      <template v-if="isProcessRunning" #title-append>
        <h6 class="mt-2">
          <i> ({{ __tc('process_is_running') }}) </i>
        </h6>
      </template>
      <template #after-title>
        <h6 v-if="formData.lastSyncDate > 0" class="text-light mt-2 mr-2">
          {{
            formData.lastSyncDate === 0
              ? '---'
              : t('last_updated_on_date', { date: datetime(formData.lastSyncDate) })
          }}
        </h6>
        <MButton
          id="update-now-btn"
          :disabled="isProcessRunning"
          variant="primary"
          :loading="updateNowProcessing"
          @click="updateEoslManually"
          >{{ __tc('update_now') }}</MButton
        >
      </template>
    </FlotoPageHeader>
    <MRow>
      <MCol :size="6">
        <FlotoForm layout="vertical" @submit="handleSubmit">
          <FlotoFormItem :label="`${tc('enable_schedule')}`">
            <MSwitch id="enable-switch" v-model="formData.enableSchedule" size="small" />
          </FlotoFormItem>
          <div v-if="formData.enableSchedule" class="mb-2">
            <span class="text-neutral"
              ><i>{{ tc('schedule_type_daily') }}</i></span
            >
          </div>
          <FlotoFormItem
            v-if="formData.enableSchedule"
            id="hour-input"
            rules="required"
            :label="tc('time', { type: '' })"
            style="width: 100%"
            v-model="formData.recurringStartHour"
          >
            <HourInput v-model="formData.recurringStartHour" />
          </FlotoFormItem>

          <FlotoFormItem id="notify-to-picker" :label="t('notify_to')">
            <FlotoTechnicianPicker
              :model-value="formData.notifyTechnicianIds"
              as-input
              multiple
              @update:model-value="formData.notifyTechnicianIds = $event"
            />
          </FlotoFormItem>

          <FlotoFormItem id="proxy-server-picker" :label="`${tc('proxy_server')}`">
            <ProxyServerPicker
              v-model="formData.proxyConfigId"
              as-input
              searchable
              :placeholder="`${tc('proxy_server')} `"
              :types="['configure_manually', 'dmz']"
            />
          </FlotoFormItem>

          <template #submit>
            <div class="flex justify-end pb-4">
              <MButton id="update-btn" type="submit" :loading="processing">
                {{ t('save') }}
              </MButton>
              <FlotoLink
                id="cancel-btn"
                :to="modulesStore.getModuleRoute('admin')"
                as-button
                variant="default"
              >
                {{ t('cancel') }}
              </FlotoLink>
            </div>
          </template>
        </FlotoForm>
      </MCol>
    </MRow>
  </FlotoContentLoader>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useModulesStore } from '@/state/modulesStore'
import datetime from '@/filters/datetime'
import ProxyServerPicker from '@/components/data-picker/proxy-server-picker.vue'
import HourInput from '@/components/schedule/hour-input.vue'
import {
  getEoslSyncSettingApi,
  updateEoslSyncSettingApi,
  updateEoslSyncSettingManuallApi,
  getProcessStatusApi,
} from './eosl-management-api'

defineOptions({
  name: 'UpdateEoslDb',
})

const { t, tc, __tc } = useI18n()
const modulesStore = useModulesStore()

const formData = ref({
  enableSchedule: false,
  recurringStartHour: undefined,
  notifyTechnicianIds: [],
  proxyConfigId: null,
  lastSyncDate: undefined,
})
const processing = ref(false)
const updateNowProcessing = ref(false)
const isProcessRunning = ref(false)

const getProcessStatus = () => {
  getProcessStatusApi().then((data) => {
    isProcessRunning.value = data
  })
}

const getEoslConfig = () => {
  getEoslSyncSettingApi().then((data) => {
    formData.value = { ...data }
  })
}

const handleSubmit = () => {
  processing.value = true
  updateEoslSyncSettingApi(formData.value)
    .then((data) => {
      formData.value = { ...data }
    })
    .finally(() => (processing.value = false))
}

const updateEoslManually = () => {
  updateNowProcessing.value = true
  updateEoslSyncSettingManuallApi()
    .then(() => {
      updateNowProcessing.value = false
      isProcessRunning.value = true
    })
    .catch(() => {
      updateNowProcessing.value = false
    })
}

onMounted(() => {
  getEoslConfig()
  getProcessStatus()
})
</script>
