<template>
  <AdminPage :remove-scroll="true">
    <div class="flex flex-col flex-1">
      <MTab
        v-model:activeKey="currentTab"
        position="left"
        class="!px-4 email-server-tabs flex-tab admin-hide-tabnav"
      >
        <MTabPane key="patch_repository" :tab="tc('patch_repository')" class="flex flex-col h-100">
          <PatchRepository :key="currentTab" @navigate="handleNavigate" />
        </MTabPane>
        <MTabPane
          key="application_updates"
          :tab="tc('application_updates')"
          class="flex flex-col h-100"
        >
          <ApplicationUpdates :key="currentTab" />
        </MTabPane>
        <MTabPane key="file_server" :tab="tc('file_server')" class="flex flex-col h-100">
          <FileServer v-if="currentTab === 'file_server'" @navigate="handleNavigate" />
        </MTabPane>
        <MTabPane
          key="network-distribution"
          :tab="tc('network_distribution')"
          class="flex flex-col h-100"
        >
          <AccessControls :key="currentTab" />
        </MTabPane>
        <MTabPane key="patch_control" :tab="tc('patch_control')" class="flex flex-col h-100">
          <PatchControl
            v-if="currentTab === 'patch_control'"
            :save-fn="saveApprovalPolicy"
            :default-value="approvalPolicyData"
          />
        </MTabPane>
        <MTabPane
          key="os_vendor_patches"
          :tab="tc('os_vendor_patches')"
          class="flex flex-col h-100"
        >
          <OsVendorPatches v-if="currentTab === 'os_vendor_patches'" />
        </MTabPane>
        <MTabPane
          key="deployment_notification"
          :tab="`${tc('deployment')} ${tc('notification')}`"
          class="flex flex-col h-100"
        >
          <DeploymentNotifications :key="currentTab" />
        </MTabPane>
        <MTabPane key="patch_audit" :tab="tc('patch_audit')" class="flex flex-col h-100">
          <PatchAudit v-if="currentTab === 'patch_audit'" />
        </MTabPane>
      </MTab>
    </div>
  </AdminPage>
</template>

<script setup>
import { ref, reactive, computed, inject, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import PatchRepository from '../components/patch-settings/patch-repository.vue'
import DeploymentNotifications from '../components/patch-settings/deployment-notifications.vue'
import PatchAudit from '../components/patch-settings/patch-audit.vue'
import FileServer from '../components/patch-settings/file-server.vue'
import AccessControls from './access-controls.vue'
import ApplicationUpdates from '../components/patch-settings/application-updates.vue'
import PatchControl from '../components/patch-settings/patch-control.vue'
import OsVendorPatches from '../components/patch-settings/os-vendor-patches.vue'
import { getPatchApprovalPolicyApi, updatePatchApprovalPolicyApi } from '../patch-management-api'

defineOptions({ name: 'PatchSettings' })

const { t, tc } = useI18n()

const route = useRoute()
const router = useRouter()

const currentTab = ref(route.query.tab || 'patch_repository')
watch(
  () => route.query.tab,
  (tab) => {
    if (tab) currentTab.value = tab
  }
)

// Each tab's title/description lives in the single admin shell header; the tab
// components no longer render their own second header. Keys mirror what each
// component previously passed to its FlotoPageHeader.
const setAdminPageHeader = inject('setAdminPageHeader', null)
const tabHeaders = computed(() => ({
  patch_repository: {
    title: tc('patch_repository'),
    description: tc('patch_repository_description'),
  },
  application_updates: {
    title: tc('application_updates'),
    description: tc('configuration_application_updates'),
  },
  file_server: { title: tc('file_server'), description: tc('configure_file_server_settings') },
  'network-distribution': {
    title: tc('network_distribution'),
    description: tc('configure_network_distribution_settings'),
  },
  patch_control: { title: tc('patch_control'), description: tc('patch_control_description') },
  os_vendor_patches: {
    title: tc('os_vendor_patches'),
    description: tc('configure_os_vendor_patches_settings'),
  },
  deployment_notification: {
    title: t('deployment_notification'),
    description: tc('deployment_notification_description'),
  },
  patch_audit: { title: tc('patch_audit'), description: tc('patch_audit_description') },
}))
const activeHeader = computed(() => tabHeaders.value[currentTab.value])
watch(activeHeader, (header) => setAdminPageHeader?.(header), { immediate: true })

const approvalPolicyData = reactive({})

// Drive the route's ?tab= query, not just the local ref: the left admin sidebar
// highlights the active tab off that query, so a recommended-action jump must
// update the URL to keep the sidebar selection in sync. The route.query.tab
// watcher above then updates currentTab.
function handleNavigate(tabKey) {
  if (route.query.tab === tabKey) return
  router.push({ query: { ...route.query, tab: tabKey } })
}

function getPatchApprovalPolicy() {
  return getPatchApprovalPolicyApi().then((data) => {
    Object.assign(approvalPolicyData, data)
  })
}

function saveApprovalPolicy(approvalData) {
  return updatePatchApprovalPolicyApi(approvalData).then((data) => {
    Object.assign(approvalPolicyData, data)
  })
}

// created
getPatchApprovalPolicy()
</script>
