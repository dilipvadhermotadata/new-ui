<template>
  <FlotoContentLoader :loading="loading">
    <MRow
      ><MCol :size="6"
        ><FlotoForm @submit="handleSubmit">
          <FlotoFormItem
            id="deployment-notification-frequency"
            v-model="formData.timeInterval"
            vid="timeInterval"
            rules="max_value:24|min_value:1"
            :label="t('deployment_notification_frequency')"
          >
            <MInputGroup compact class="input-group-container">
              <div class="flex-1">
                <MInputNumber
                  id="deployment-notification-frequency-input"
                  :value="formData.timeInterval"
                  :precision="0"
                  @change="(val) => (formData.timeInterval = val ?? '')"
                />
              </div>
              <div
                class="pl-2 pr-2 py-1 bg-neutral-lightest flex items-center justify-center text-neutral border-solid border-neutral-lighter border-l-0 border-t border-b border-r rounded rounded-tl-none rounded-bl-none"
                style="display: inline-flex"
              >
                {{ tc('hours', 2) }}
              </div>
            </MInputGroup>
          </FlotoFormItem>
          <span class="text-neutral"
            ><i>{{
              `${t('next_execution_time_with_date', { date: formatDateTime(formData.nextRunTime) })}`
            }}</i></span
          >
          <MDivider />
          <template v-slot:submit>
            <div class="flex justify-end">
              <MButton id="update-btn" type="submit" :loading="processing">
                {{ t('update') }}
              </MButton>
              <FlotoLink id="cancel-btn" :to="getModuleRoute('admin')" as-button variant="default">
                {{ t('cancel') }}
              </FlotoLink>
            </div>
          </template>
        </FlotoForm>
      </MCol></MRow
    >
  </FlotoContentLoader>
</template>
<script setup>
import { ref, reactive } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useModules } from '@/composables/useModules'
import datetimeFilter from '@/filters/datetime.js'
import {
  getDeploymentNotificationApi,
  updateDeploymentNotificationApi,
} from '@modules/patch-management/patch-management-api'

defineOptions({ name: 'DeploymentNotifications' })

const { t, tc } = useI18n()
const { getModuleRoute } = useModules()
const formatDateTime = (value) => datetimeFilter(value)

const processing = ref(false)
const loading = ref(true)
const formData = reactive({})

function getDeploymentNotification() {
  getDeploymentNotificationApi().then((data) => {
    Object.assign(formData, data)
    loading.value = false
  })
}

function handleSubmit() {
  processing.value = true
  updateDeploymentNotificationApi(formData)
    .then((data) => {
      Object.assign(formData, data)
    })
    .finally(() => (processing.value = false))
}

// created
getDeploymentNotification()
</script>
