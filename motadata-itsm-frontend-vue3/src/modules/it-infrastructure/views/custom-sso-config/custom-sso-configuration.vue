<template>
  <AdminPage remove-scroll>
    <FlotoFixedView>
      <MTab
        v-model:activeKey="currentTab"
        position="left"
        class="!px-4 email-server-tabs flex-tab admin-hide-tabnav"
      >
        <MTabPane key="login_provider" :tab="tc('login_provider', 2)" class="flex flex-col h-100">
          <div
            v-if="currentTab === 'login_provider'"
            class="w-full flex-1 min-h-full flex flex-col h-full"
          >
            <FlotoScrollView class="h-full">
              <div class="flex flex-col flex-1 h-full">
                <CustomSsoConfigList />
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
              <div class="flex flex-col flex-1 h-full">
                <CustomSsoUserImportList />
              </div>
            </FlotoScrollView>
          </div>
        </MTabPane>
      </MTab>
    </FlotoFixedView>
  </AdminPage>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import CustomSsoConfigList from './custom-sso-config-list.vue'
import CustomSsoUserImportList from './custom-sso-user-import-list.vue'

defineOptions({ name: 'CustomSsoConfigurations' })

const { tc } = useI18n()

const route = useRoute()
const router = useRouter()

// The internal tab nav is hidden (admin-hide-tabnav) — the admin sidebar's nested
// menu drives this page via ?tab. Keep the URL in sync so the sidebar highlights
// the active sub-section.
const VALID_TABS = ['login_provider', 'user_import']
const currentTab = computed({
  get: () => {
    const fromQuery = route.query.tab
    return VALID_TABS.includes(fromQuery) ? fromQuery : 'login_provider'
  },
  set: (val) => {
    if (!VALID_TABS.includes(val)) return
    router.replace({ query: { ...route.query, tab: val } })
  },
})
</script>
