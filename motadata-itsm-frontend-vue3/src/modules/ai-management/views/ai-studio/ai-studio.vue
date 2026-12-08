<template>
  <AdminPage :remove-scroll="true">
    <div class="flex flex-col flex-1 h-full">
      <!-- Tabs Section -->
      <MTab v-model:activeKey="currentTab" class="ai-studio-tabs">
        <MTabPane v-for="tab in tabs" :key="tab.key">
          <template #tab>
            <div class="flex items-center">
              <MIcon :name="tab.icon" size="lg" class="mr-1" />
              <span>{{ tab.title }}</span>
            </div>
          </template>
        </MTabPane>
      </MTab>

      <AgentTab
        v-if="currentTab === 'agents'"
        :search-title="searchTitle"
        :dashboard-module-name="dashboardModuleName"
        :default-qualifications="defaultQualifications"
        :back-link="backLink"
      />

      <TeamTab
        v-else
        :search-title="searchTitle"
        :dashboard-module-name="dashboardModuleName"
        :default-qualifications="defaultQualifications"
        :back-link="backLink"
      />
    </div>
  </AdminPage>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import AgentTab from './agent-tab.vue'
import TeamTab from './team-tab.vue'

defineOptions({
  name: 'AiStudio',
})

const props = defineProps({
  searchTitle: { type: String, default: null },
  dashboardModuleName: { type: String, default: null },
  defaultQualifications: { type: Object, default: null },
  backLink: { type: Object, default: undefined },
})

const { tc } = useI18n()
const route = useRoute()
const router = useRouter()

const currentTab = computed({
  get: () => (['agents', 'teams'].includes(route.query.tab) ? route.query.tab : 'agents'),
  set: (val) => router.replace({ query: { ...route.query, tab: val } }),
})

const tabs = computed(() => [
  {
    key: 'agents',
    title: tc('agent', 2),
    icon: 'agent',
  },
  {
    key: 'teams',
    title: tc('team', 2),
    icon: 'users',
  },
])
</script>

<style scoped>
.ai-studio-tabs {
  /* No horizontal padding — the admin shell already supplies the page gutter, and
     adding one here double-inset the tabs from the header and table below. */
  width: fit-content;
}

/* Two short tabs never overflow — kill Ant's responsive "more" (...) menu and
   its reserved space, which fit-content sizing otherwise trips into showing. */
.ai-studio-tabs :deep(.ant-tabs-nav-operations) {
  display: none !important;
}

.ai-studio-tabs :deep(.ant-tabs-nav-wrap) {
  overflow: visible !important;
}
</style>
