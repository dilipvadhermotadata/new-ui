<template>
  <FlotoDrawer width="55%" :open="isDrawerOpen" @hide="hideDrawer">
    <template #title> {{ patchDeployment.name }}: {{ patchDeployment.displayName }} </template>

    <!-- Patch Deployment Tab -->
    <MTab v-model:activeKey="activeTabKey" size="small">
      <MTabPane key="patch-deployment" :tab="tc('patch_deployment')">
        <FlotoCrudContainer
          as-table
          :fetch-fn="getAutoPatchDeployments"
          :columns="tableColumns"
          immediate
        >
          <template #name="{ item }">
            <td class="text-ellipsis">
              <ResourceListTitle
                :name="item.name"
                open-in-new-tab
                :link="
                  modulesStore.getModuleRoute('remote-deployment', 'view', {
                    params: { id: item.id, configType: moduleName },
                  })
                "
                v-bind="$attrs"
              >
              </ResourceListTitle>
            </td>
          </template>

          <template #deploymentPolicyId="{ item }">
            <td class="text-ellipsis">
              <DeploymentPolicyPicker v-model="item.deploymentPolicyId" disabled />
            </td>
          </template>

          <template #remoteDeployStage="{ item }">
            <td class="text-ellipsis">
              <DeploymentStagePicker v-model="item.remoteDeployStage" disabled />
            </td>
          </template>

          <template #totalInstallations="{ item }">
            <td class="text-ellipsis">
              {{ item.totalInstallations }}
            </td>
          </template>

          <template #createdAt="{ item }">
            <td class="text-ellipsis">
              {{ datetime(item.createdAt) }}
            </td>
          </template>

          <template #updatedAt="{ item }">
            <td class="text-ellipsis">
              {{ datetime(item.updatedAt) }}
            </td>
          </template>
        </FlotoCrudContainer>
      </MTabPane>

      <!-- Analytics Tab -->
      <MTabPane key="analytics" :tab="tc('analytics')">
        <AnalyticsTab :patch-deployment="patchDeployment" />
      </MTabPane>
    </MTab>

    <template #actions="{ hide }">
      <MButton id="cancel-btn" variant="default" @click="handleCancel(hide)">
        {{ tc('cancel') }}
      </MButton>
    </template>
  </FlotoDrawer>
</template>

<script setup>
import { ref, computed, defineExpose } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useModulesStore } from '@/state/modulesStore'
import ResourceListTitle from '@components/resource/resource-list-title.vue'
import DeploymentPolicyPicker from '@components/data-picker/deployment-policy-picker.vue'
import DeploymentStagePicker from '@components/data-picker/deployment-stage-picker.vue'
import { searchRemoteDeploymentApi } from '@modules/remote-deployment/remote-deployment-api'
import {
  buildFlatQualificationStructure,
  buildRelationalQualificationStructure,
} from '@data/qualification'
import datetime from '@/filters/datetime'
import AnalyticsTab from './analytics-tab.vue'
import constants from '@constants'

defineOptions({ name: 'AutoPatchDeploymentsDrawer' })

const props = defineProps({
  patchDeployment: { type: Object, required: true },
})

const { t, tc } = useI18n()
const modulesStore = useModulesStore()

const isDrawerOpen = ref(false)
const activeTabKey = ref('patch-deployment')
const moduleName = constants.PATCH_REMOTE_DEPLOYMENT

const tableColumns = computed(() => [
  { key: 'name', name: `${tc('id')}` },
  { key: 'displayName', name: `${tc('name')}` },
  {
    key: 'remoteDeployStage',
    name: `${tc('status')}`,
    width: '120px',
    minWidth: '120px',
  },
  {
    key: 'deploymentPolicyId',
    name: `${tc('deployment_policy')}`,
  },
  { key: 'totalInstallations', name: `${tc('total_installation')}` },
  { key: 'createdAt', name: `${tc('created_time')}` },
  { key: 'updatedAt', name: `${tc('updated_time')}` },
])

function hideDrawer() {
  setTimeout(() => {
    isDrawerOpen.value = false
    activeTabKey.value = 'patch-deployment'
  }, 200)
}

function handleCancel(hide) {
  hide()
  activeTabKey.value = 'patch-deployment'
}

function getAutoPatchDeployments(limit, offset, sortedColumn) {
  const qual = buildFlatQualificationStructure([
    buildRelationalQualificationStructure(
      'parentId',
      'equal',
      props.patchDeployment.id,
      'long',
      'db'
    ),
    buildRelationalQualificationStructure(
      'origin',
      'equal',
      'auto_patch_deploy_task',
      'enum',
      'db'
    ),
  ])
  return searchRemoteDeploymentApi(moduleName, qual, limit, offset, sortedColumn)
}
defineExpose({
  open: () => {
    isDrawerOpen.value = true
  },
})
</script>
