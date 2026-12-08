<template>
  <AdminPage remove-scroll>
    <FlotoFixedView>
      <MTab
        v-model:activeKey="currentTab"
        position="left"
        class="px-4 !mx-2 email-server-tabs flex-tab admin-hide-tabnav"
      >
        <MTabPane key="outgoing" :tab="tc('outgoing_email_server')" class="flex flex-col h-100">
          <div v-if="currentTab === 'outgoing'" class="w-full flex-1 min-h-0 flex flex-col">
            <FlotoScrollView class="h-full">
              <div class="flex flex-col flex-1 min-h-full mr-5 ml-3">
                <OutgoingEmailConfig :key="currentTab" :oauth-url="getOauthUrl" />
              </div>
            </FlotoScrollView>
          </div>
        </MTabPane>
        <MTabPane
          v-if="hasRequestModule"
          key="incoming"
          :tab="tc('incoming_email_server', 2)"
          class="flex flex-col h-100"
        >
          <div v-if="currentTab === 'incoming'" class="w-full flex-1 min-h-0 flex flex-col">
            <FlotoScrollView class="h-full">
              <div class="flex flex-col flex-1 min-h-full mr-5 ml-3">
                <IncomingEmailConfig :key="currentTab" :oauth-url="getOauthUrl" />
              </div>
            </FlotoScrollView>
          </div>
        </MTabPane>
        <MTabPane
          v-if="hasRequestModule"
          key="emailpreference"
          :tab="tc('email_preference')"
          class="flex flex-col h-100"
        >
          <div
            v-if="currentTab === 'emailpreference'"
            class="w-full flex-1 min-h-0 flex flex-col"
          >
            <FlotoScrollView class="h-full">
              <div class="flex flex-col flex-1 min-h-full px-4">
                <EmailPreferenceConfig :key="currentTab" />
              </div>
            </FlotoScrollView>
          </div>
        </MTabPane>
      </MTab>
    </FlotoFixedView>
  </AdminPage>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import { useLicenseComputed } from '@/state/license/helpers'
import { usePreferenceComputed } from '@/state/preference/helpers'
import { useWorkflowPickerDataLoader } from '@/components/workflow/composables/useWorkflowPickerDataLoader'
import Constants from '@constants'
import IncomingEmailConfig from '../components/incoming-email-config.vue'
import OutgoingEmailConfig from '../components/outgoing-email-config.vue'
import EmailPreferenceConfig from '../components/email-preference-config.vue'

defineOptions({ name: 'EmailServerConfig' })

const route = useRoute()
const { tc } = useI18n()
const { availableModules } = useLicenseComputed()
const { tenantPrefrences } = usePreferenceComputed()
const { ensurePickerData } = useWorkflowPickerDataLoader()

const currentTab = ref(route.query.tab || 'outgoing')
watch(
  () => route.query.tab,
  (tab) => {
    if (tab) currentTab.value = tab
  }
)

// Pre-load picker data (Vue 2 loaded this globally at app startup)
ensurePickerData(['category', 'technicianGroup', 'company'], Constants.REQUEST)

const hasRequestModule = computed(() => {
  return (availableModules.value || []).indexOf(Constants.REQUEST) >= 0
})

const getOauthUrl = computed(() => {
  return `${tenantPrefrences.value?.baseUrl?.value || ''}/oauth/callback`
})

// mounted — check _setup query param
onMounted(() => {
  const setup = route.query._setup
  if (setup) {
    try {
      const decodedSetup = JSON.parse(atob(decodeURIComponent(setup)))
      if (decodedSetup.defaultData && decodedSetup.defaultData.currentTab) {
        currentTab.value = decodedSetup.defaultData.currentTab
      }
    } catch (e) {
      // ignore
    }
  }
})
</script>
