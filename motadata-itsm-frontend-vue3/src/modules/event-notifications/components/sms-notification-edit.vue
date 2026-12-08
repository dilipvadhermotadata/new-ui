<template>
  <FlotoFixedView>
    <div class="flex flex-col h-full">
      <div class="flex-shrink-0">
        <MRow :gutter="0" class="px-4">
          <MCol :lg="8" :sm="10" auto-size>
            <FlotoPageHeader
              use-divider
              :use-padding="false"
              :back-link="
                getModuleRoute('event-notifications', '', {
                  query: {
                    type: 'smsNotification',
                    moduleName: notification.moduleName,
                  },
                })
              "
              :title="notification.name || ''"
            >
              <template #after-title>
                <div class="inline-flex justify-end">
                  <MButton :loading="processing" @click="submitForm">
                    {{ t('update') }}
                  </MButton>
                  <FlotoLink
                    :to="
                      getModuleRoute('event-notifications', '', {
                        query: {
                          type: 'smsNotification',
                          moduleName: notification.moduleName,
                        },
                      })
                    "
                    as-button
                    variant="default"
                    class="mx-1"
                  >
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
                  <MRow>
                    <MCol>
                      <FlotoFormItem :label="t('activate')">
                        <MSwitch
                          :checked="notification.enabled"
                          size="small"
                          @change="notification.enabled = $event"
                        />
                      </FlotoFormItem>
                      <FlotoFormItem>
                        <SmsActionInput
                          v-model="notification"
                          use-sms-content
                          :is-notification="true"
                          :module-name="notificationModuleName"
                          :sms-content-style="{ marginTop: '12px' }"
                          :show-count="true"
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
import { useModules } from '@/composables/useModules'
import SmsActionInput from '@/components/action/sms-action-input.vue'
import { updateNotificationApi, getNotificationApi } from '../event-notifications-api'

defineOptions({ name: 'EditSmsNotificaiton' })

const { t, tc } = useI18n()
const route = useRoute()
const router = useRouter()
const { getModuleRoute } = useModules()

const formRef = ref(null)
const loading = ref(true)
const processing = ref(false)
const notification = ref({})
const daysInputEnable = ref(false)

const notificationModuleName = computed(() => {
  return notification.value.moduleName
})

// Submit button lives in the fixed header, outside FlotoForm — trigger via ref
function submitForm() {
  formRef.value?.submit()
}

function getNotification(moduleName, id) {
  return getNotificationApi(moduleName, id).then(
    (response) => {
      notification.value = response
      daysInputEnable.value = response.notifyDays > 0
      loading.value = false
    },
    () => router.replace({ name: '404' })
  )
}

function handleSave() {
  processing.value = true
  return updateNotificationApi(notification.value)
    .then(() => {
      router.push(
        getModuleRoute('event-notifications', '', {
          query: {
            type: 'smsNotification',
            moduleName: notification.value.moduleName,
          },
        })
      )
    })
    .catch(() => (processing.value = false))
}

// created() equivalent
getNotification(route.params.moduleName, route.params.id)
</script>
