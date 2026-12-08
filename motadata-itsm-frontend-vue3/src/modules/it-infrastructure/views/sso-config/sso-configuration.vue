<template>
  <AdminPage :remove-scroll="true">
    <FlotoFixedView>
      <MTab
        v-model:activeKey="currentTab"
        position="left"
        class="!px-4 email-server-tabs flex-tab admin-hide-tabnav"
      >
        <MTabPane
          key="identity_provider"
          :tab="tc('identity_provider', 2)"
          class="flex flex-col h-100"
        >
          <div
            v-if="currentTab === 'identity_provider'"
            class="w-full flex-1 min-h-full flex flex-col h-full"
          >
            <FlotoScrollView class="h-full">
              <div class="flex flex-col flex-1 h-full">
                <SsoConfigList />
              </div>
            </FlotoScrollView>
          </div>
        </MTabPane>
        <MTabPane key="user_import" :tab="tc('user_import', 2)" class="flex flex-col h-100">
          <div
            v-if="currentTab === 'user_import'"
            class="w-full flex-1 min-h-full flex flex-col h-full"
          >
            <FlotoScrollView class="h-full">
              <div class="flex flex-col flex-1 h-full"><SsoUserImportList /></div>
            </FlotoScrollView>
          </div>
        </MTabPane>
        <MTabPane key="sso_preference" :tab="tc('sso_preference')" class="flex flex-col h-100">
          <div
            v-if="currentTab === 'sso_preference'"
            class="w-full flex-1 min-h-full flex flex-col h-full"
          >
            <FlotoScrollView class="h-full">
              <div class="flex flex-col flex-1 h-full"><SsoPreference /></div>
            </FlotoScrollView>
          </div>
        </MTabPane>
      </MTab>
    </FlotoFixedView>
  </AdminPage>
</template>

<script setup>
import { computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import SsoConfigList from './sso-config-list.vue'
import SsoPreference from './sso-preference.vue'
import SsoUserImportList from './sso-user-import-list.vue'
import { useTechnicianMethods } from '@/state/technician'

defineOptions({ name: 'SsoConfigurations' })

const { tc } = useI18n()
const { fetchTechnicians } = useTechnicianMethods()

const route = useRoute()
const router = useRouter()

// The internal tab nav is hidden (admin-hide-tabnav) — the admin sidebar's nested
// menu drives this page via ?tab. Keep the URL in sync so the sidebar highlights
// the active sub-section.
const VALID_TABS = ['identity_provider', 'user_import', 'sso_preference']
const currentTab = computed({
  get: () => {
    const fromQuery = route.query.tab
    return VALID_TABS.includes(fromQuery) ? fromQuery : 'identity_provider'
  },
  set: (val) => {
    if (!VALID_TABS.includes(val)) return
    router.replace({ query: { ...route.query, tab: val } })
  },
})

onMounted(() => {
  fetchTechnicians()
})
</script>
