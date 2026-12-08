<template>
  <AdminPage :remove-scroll="true">
    <FlotoFixedView>
      <MTab
        v-model:activeKey="currentTab"
        position="left"
        class="!px-4 !pl-2 min-h-full h-full flex-tab admin-hide-tabnav"
      >
        <MTabPane
          key="emailNotification"
          :tab="tc('app_notification')"
          class="flex flex-col h-full"
        >
          <FlotoScrollView v-if="currentTab === 'emailNotification'" class="flex-1">
            <EmailNotificationList :key="currentTab" />
          </FlotoScrollView>
        </MTabPane>
        <MTabPane
          v-if="hasRequestModule"
          key="smsNotification"
          :tab="tc('sms_notification')"
          class="flex flex-col h-full"
        >
          <FlotoScrollView v-if="currentTab === 'smsNotification'" class="flex-1">
            <SmsNotificationList :key="currentTab" />
          </FlotoScrollView>
        </MTabPane>
        <MTabPane
          key="smsGatewayConfiguration"
          :tab="tc('sms_gateway_configuration')"
          class="flex flex-col h-full"
        >
          <FlotoScrollView v-if="currentTab === 'smsGatewayConfiguration'" class="flex-1">
            <div class="px-4">
              <SMSGatwayConfigTab :module-name="Constants.REQUEST" />
            </div>
          </FlotoScrollView>
        </MTabPane>
      </MTab>
    </FlotoFixedView>
  </AdminPage>
</template>

<script setup>
import { ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
import { useLicenseComputed } from '@/state/license/helpers'
import EmailNotificationList from '../../email-notification/views/list.vue'
import SmsNotificationList from '../components/sms-notification-list.vue'
import SMSGatwayConfigTab from '../components/sms-gatway-config-tab.vue'

defineOptions({ name: 'EventNotificationsList' })

const { t, tc } = useI18n()
const route = useRoute()
const { availableModules } = useLicenseComputed()

const currentTab = ref(route.query.type || 'emailNotification')

// Keep the active tab in sync when the admin sidebar deep-links to a sub-section
// (the admin RouterView keys on path, so a query-only change won't remount).
watch(
  () => route.query.type,
  (type) => {
    if (type) currentTab.value = type
  }
)

const hasRequestModule = availableModules.value.indexOf(Constants.REQUEST) >= 0
</script>
