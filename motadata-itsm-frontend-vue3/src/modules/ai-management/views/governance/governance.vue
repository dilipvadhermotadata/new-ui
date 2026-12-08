<template>
  <AdminPage :remove-scroll="true">
    <FlotoFixedView>
      <MTab
        v-model:activeKey="currentTab"
        position="left"
        class="!px-4 !pl-2 min-h-full h-full flex-tab admin-hide-tabnav"
      >
        <MTabPane
          v-if="hasAiStudioLicense"
          key="analytics"
          :tab="t('analytics')"
          class="flex flex-col h-full"
        >
          <AnalyticsTab v-if="currentTab === 'analytics'" :key="currentTab" />
        </MTabPane>
        <MTabPane
          v-if="hasAiStudioLicense"
          key="general"
          :tab="t('general')"
          class="flex flex-col h-full"
        >
          <FlotoScrollView v-if="currentTab === 'general'" class="flex-1">
            <GeneralTab :key="currentTab" />
          </FlotoScrollView>
        </MTabPane>
        <MTabPane key="vector_store" :tab="t('vector_store')" class="flex flex-col h-full">
          <ConfigurationTab v-if="currentTab === 'vector_store'" :key="currentTab" />
        </MTabPane>
      </MTab>
    </FlotoFixedView>
  </AdminPage>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import { useLicenseComputed } from '@/state/license'
import { useTaskPermissions } from '@/composables/useTaskPermission'
import constants from '@/constants'
import AnalyticsTab from './components/analytics-tab.vue'
import GeneralTab from './components/general-tab.vue'
import ConfigurationTab from './components/configuration-tab.vue'

defineOptions({
  name: 'AiGovernance',
})

const { t } = useI18n()
const route = useRoute()

const currentTab = ref(route.query.tab || 'analytics')

// Keep the active tab in sync when the admin sidebar deep-links to a sub-section
// (the admin RouterView keys on path, so a query-only change won't remount).
watch(
  () => route.query.tab,
  (tab) => {
    if (tab) currentTab.value = tab
  }
)

// Permissions & Licenses
const { license, availableModules } = useLicenseComputed()
const { hasTaskPermission } = useTaskPermissions()

const isAiSimilarityLicenseEnabled = computed(() => {
  return availableModules.value?.includes(constants.AI_GOVERNANCE) || license.value?.aiEnabled
})

// Check if AI_STUDIO license is available
const hasAiStudioLicense = computed(() => {
  return availableModules.value?.includes(constants.AI_STUDIO)
})

const hasAiGovernancePermission = computed(() => {
  // Technician has 'Manage AI Governance' permission
  return hasTaskPermission('admin', 'manage_ai_governance')
})

const hasVectorStorePermission = computed(() => {
  // Technician has 'Manage Vector Store' permission under 'Manage AI Governance'
  return hasTaskPermission('admin', 'manage_vector_store') || hasAiGovernancePermission.value
})

onMounted(() => {
  // Set default tab based on license — but respect an explicit deep-link.
  if (!route.query.tab && !hasAiStudioLicense.value) {
    // If only AI_TEXT_INTELLIGENCE license, default to vector_store tab
    currentTab.value = 'vector_store'
  }
})
</script>
