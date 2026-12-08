<template>
  <AdminPage remove-scroll>
    <FlotoFixedView>
      <FlotoScrollView v-floto-popup-scroll class="h-full px-4">
        <MTab
          v-model:activeKey="currentTab"
          position="left"
          class="px-4 email-server-tabs flex-tab admin-hide-tabnav"
        >
          <MTabPane key="endpoint_scopes" :tab="tc('endpoint_scopes')" class="flex flex-col h-100">
            <EndpointScopes v-if="currentTab === 'endpoint_scopes'" />
          </MTabPane>
          <MTabPane key="scope_policies" :tab="tc('scope_policies')" class="flex flex-col h-100">
            <ScopePolicies v-if="currentTab === 'scope_policies'" />
          </MTabPane>
          <MTabPane
            key="endpoint_audit"
            :tab="`${t('endpoint_audit')}`"
            class="flex flex-col h-100"
          >
            <EndpointAudit v-if="currentTab === 'endpoint_audit'" />
          </MTabPane>
        </MTab>
      </FlotoScrollView>
    </FlotoFixedView>
  </AdminPage>
</template>

<script setup>
import { computed, inject, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import EndpointScopes from './endpoints-scope.vue'
import ScopePolicies from './endpoint-scope-policy.vue'
import EndpointAudit from '../components/endpoint-management/endpoint-audit.vue'

defineOptions({ name: 'EndpointManagement' })

const route = useRoute()
const { t, tc } = useI18n()

const currentTab = ref(route.query.tab || 'endpoint_scopes')
watch(
  () => route.query.tab,
  (tab) => {
    if (tab) currentTab.value = tab
  }
)

// Drive the admin shell's single header from the active tab instead of rendering
// a second per-tab header inside each pane.
const setAdminPageHeader = inject('setAdminPageHeader', null)
const tabHeaders = computed(() => ({
  endpoint_scopes: { title: tc('endpoint_scopes'), description: t('endpoint_scopes_description') },
  scope_policies: { title: tc('scope_policies'), description: t('scope_policies_description') },
  endpoint_audit: { title: t('endpoint_audit'), description: t('endpoint_audit_description') },
}))
watch([currentTab, tabHeaders], () => setAdminPageHeader?.(tabHeaders.value[currentTab.value]), {
  immediate: true,
})
</script>
