<template>
  <FlotoFixedView>
    <div class="flex flex-col h-full">
      <div class="flex-shrink-0">
        <MRow :gutter="0" class="px-4">
          <MCol :lg="8" :sm="10" auto-size>
            <FlotoPageHeader
              use-divider
              :use-padding="false"
              :back-link="backRoute"
              :title="notification.name || ''"
            >
              <template #after-title>
                <div class="inline-flex justify-end">
                  <HardwareChangeConfigurationDrawer
                    v-if="notification.name === 'Notify Subscribers When Hardware Change Detects'"
                    :notification="notification"
                  />
                  <USBDetectionConfigurationDrawer
                    v-if="notification.name === 'Notify Subscribers upon USB Device detection'"
                    :notification="notification"
                  />
                  <MButton id="update-btn" :loading="processing" class="!mx-2" @click="submitForm">
                    {{ t('update') }}
                  </MButton>
                  <FlotoLink :to="backRoute" as-button variant="default" class="mx-1">
                    {{ t('cancel') }}
                  </FlotoLink>
                </div>
              </template>
            </FlotoPageHeader>
          </MCol>
        </MRow>
      </div>

      <div class="flex-1 min-h-0">
        <FlotoScrollView class="h-full">
          <FlotoContentLoader :loading="loading" skeleton="form" class="h-full flex flex-col">
            <FlotoForm ref="formRef" @submit="handleSave">
              <MRow v-if="notification.id" :gutter="0" class="px-4">
                <MCol :lg="8" :sm="10" auto-size>
                  <ManageSubscriberForm
                    v-if="notification.name !== 'Review Email Template'"
                    v-model="notification"
                    :module-name="notification.moduleName"
                    :days-input-enable="daysInputEnable"
                    :days-reminder-enable="daysReminderEnable"
                  />
                  <MRow>
                    <MCol>
                      <FlotoFormItem :label="t('activate')">
                        <MSwitch
                          :checked="notification.enabled"
                          :disabled="notification.alwaysEnable"
                          size="small"
                          @change="notification.enabled = $event"
                        />
                      </FlotoFormItem>
                      <FlotoFormItem
                        v-if="notification.supportCCEmails && !isTechnicianReplyNotification"
                        :label="tc('notify_cc_user')"
                      >
                        <MSwitch
                          :checked="notification.notifyCCUsers"
                          size="small"
                          @change="notification.notifyCCUsers = $event"
                        />
                      </FlotoFormItem>
                      <FlotoFormItem>
                        <EmailNotificationActionInput
                          v-model="notification"
                          :module-name="notificationModuleName"
                          :available-keywords="availableKeywords"
                          :email-content-style="{ marginTop: '12px' }"
                        />
                      </FlotoFormItem>
                    </MCol>
                  </MRow>
                </MCol>
              </MRow>
              <template #submit>
                <span />
              </template>
            </FlotoForm>
          </FlotoContentLoader>
        </FlotoScrollView>
      </div>
    </div>
  </FlotoFixedView>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
import { useModules } from '@/composables/useModules'
import ManageSubscriberForm from '../components/manage-subscriber-form.vue'
import EmailNotificationActionInput from '../components/email-notification-input.vue'
import { getServiceCatalogKeywordsApi, getKeywordsApi } from '@/state/keyword/api'
import { updateNotificationApi, getNotificationApi } from '../email-notification-api'
import HardwareChangeConfigurationDrawer from '../components/hardware-change-configuration-drawer.vue'
import USBDetectionConfigurationDrawer from '../components/usb-detection-configuration-drawer.vue'

defineOptions({ name: 'EditEmailNotificaiton' })

const { t, tc } = useI18n()
const route = useRoute()
const router = useRouter()
const { getModuleRoute } = useModules()

const formRef = ref(null)
const loading = ref(true)
const processing = ref(false)
const notification = ref({})
const daysInputEnable = ref(false)
const daysReminderEnable = ref(false)
const serviceCatalogSupportedData = ref({})
const supportedData = ref({})

const notificationModuleName = computed(() => {
  return notification.value.moduleName
})

const isTechnicianReplyNotification = computed(() => {
  return notification.value.name === 'Notify recipients when Technician replies on the request'
})

const isServiceCatalogModule = computed(() => {
  return Boolean(notificationModuleName.value === Constants.SERVICE_CATALOG && route.query.parentId)
})

const isAssetConsumableSupportedModule = computed(() => {
  return Boolean(
    notificationModuleName.value === Constants.QUANTITY_DETAILS ||
    notificationModuleName.value === Constants.ALLOCATION_DETAIL
  )
})

const backRoute = computed(() => {
  if (isServiceCatalogModule.value) {
    return getModuleRoute('service-catalog', 'edit', {
      params: {
        id: route.query.parentId,
        tabName: 'email_notification',
      },
    })
  }
  if (isAssetConsumableSupportedModule.value) {
    return getModuleRoute('event-notifications', '', {
      query: {
        type: 'emailNotification',
        moduleName: route.params.moduleName,
      },
    })
  }
  if (route.params.moduleName === Constants.ASSET_UPDATE) {
    return getModuleRoute('event-notifications', '', {
      query: {
        type: 'emailNotification',
        moduleName: route.params.moduleName,
      },
    })
  }
  return getModuleRoute('event-notifications', '', {
    query: {
      type: 'emailNotification',
      moduleName: notification.value.moduleName,
    },
  })
})

const availableKeywords = computed(() => {
  if (isServiceCatalogModule.value) {
    return serviceCatalogSupportedData.value.keywords
  }
  if (isAssetConsumableSupportedModule.value) {
    return supportedData.value
  }
  return supportedData.value.keywords
})

// created() equivalent — fetch notification before first render
getNotification(route.params.moduleName, route.params.id)

function getNotification(moduleName, id) {
  return getNotificationApi(moduleName, id)
    .then(
      (response) => {
        notification.value = response
        daysInputEnable.value =
          response.notifyDays > 0 &&
          [Constants.AUTO_TICKET_CREATE, Constants.AUTO_TASK_CREATE].indexOf(moduleName) === -1
        daysReminderEnable.value = 'notifyReminderDays' in response
        loading.value = false
      },
      () => router.replace({ name: '404' })
    )
    .finally(() => {
      getKeywords()
    })
}

function getKeywords() {
  if (isAssetConsumableSupportedModule.value && notificationModuleName.value) {
    return getKeywordsApi(notificationModuleName.value).then((data) => {
      supportedData.value = data
    })
  }
  if (isServiceCatalogModule.value) {
    return getServiceCatalogKeywordsApi(route.query.parentId).then((data) => {
      serviceCatalogSupportedData.value = data
    })
  }
}

function submitForm() {
  formRef.value?.submit()
}

function handleSave() {
  processing.value = true
  return updateNotificationApi(notification.value)
    .then(() => {
      router.push(backRoute.value)
    })
    .catch(() => (processing.value = false))
}
</script>
