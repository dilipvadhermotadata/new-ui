<template>
  <div class="w-full flex-1 min-h-0 flex flex-col px-0">
    <RedHatPatchingMethods
      :default-value="redHatPatchingData"
      :update-fn="updateRedHatPatchingMethod"
      :fetch-fn="getPatchApprovalPolicy"
    />
    <div class="tabs mb-2"></div>
    <AgentNominationList
      v-if="!redHatPatchingData.performRedHatPatchManagementThroughSatelliteServer"
    />
    <SateliteServerTab
      v-if="redHatPatchingData.performRedHatPatchManagementThroughSatelliteServer"
    />
  </div>
</template>
<script setup>
import { reactive } from 'vue'
import { useI18n } from '@/composables/useI18n'
import RedHatPatchingMethods from '../components/red-hat-patch-settings/red-hat-patching-methods.vue'
import AgentNominationList from './agent-nomination.vue'
import SateliteServerTab from '../components/red-hat-patch-settings/satelite-server-tab.vue'
import {
  getAgentSettingApi,
  updateAgentSetting,
} from '@modules/asset-management/api/discovery-agents-api'

defineOptions({ name: 'RedHatPatchSettings' })

const { tc } = useI18n()
const redHatPatchingData = reactive({})

function getPatchApprovalPolicy() {
  return getAgentSettingApi().then((data) => {
    Object.assign(redHatPatchingData, data)
  })
}

function updateRedHatPatchingMethod(approvalData) {
  return updateAgentSetting(approvalData, 'os_vendor_patch_settings').then((data) => {
    Object.assign(redHatPatchingData, data)
  })
}

// created
getPatchApprovalPolicy()
</script>
