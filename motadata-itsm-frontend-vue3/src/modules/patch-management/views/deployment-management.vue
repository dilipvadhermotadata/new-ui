<template>
  <AdminPage remove-scroll>
    <FlotoFixedView>
      <FlotoScrollView class="h-full px-4">
        <MTab
          v-model:activeKey="currentTab"
          position="left"
          class="px-4 email-server-tabs flex-tab admin-hide-tabnav"
        >
          <MTabPane
            key="deployment_policy"
            :tab="tc('deployment_policy', 2)"
            class="flex flex-col h-100"
          >
            <DeploymentPolicyList :key="currentTab" />
          </MTabPane>
          <MTabPane key="remote_office" :tab="tc('remote_office', 2)" class="flex flex-col h-100">
            <RemoteOfficeList :key="currentTab" />
          </MTabPane>
          <MTabPane
            key="computer_groups"
            :tab="tc('endpoint_group', 2)"
            class="flex flex-col h-100"
          >
            <ComputerGroupList :key="currentTab" />
          </MTabPane>
        </MTab>
      </FlotoScrollView>
    </FlotoFixedView>
  </AdminPage>
</template>

<script setup>
import { ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import DeploymentPolicyList from './deployment-policy-configuration/list.vue'
import RemoteOfficeList from './remote-office/list.vue'
import ComputerGroupList from './computer-groups.vue'

defineOptions({ name: 'DeploymentManagement' })

const { tc } = useI18n()
const route = useRoute()

const currentTab = ref(route.query.tab || 'deployment_policy')
watch(
  () => route.query.tab,
  (tab) => {
    if (tab) currentTab.value = tab
  }
)
</script>
