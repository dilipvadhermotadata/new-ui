<template>
  <AdminPage remove-scroll>
    <div class="flex flex-col flex-1">
      <MTab
        v-model:activeKey="currentTab"
        position="left"
        class="!px-4 email-server-tabs flex-tab admin-hide-tabnav"
      >
        <MTabPane key="user_preference" :tab="tc('user_preference')">
          <TenatPrefrencesForm
            v-if="currentTab === 'user_preference'"
            type="user_preference"
            :available-fields="[
              'sendUserActivationMail',
              'excludeUsersFromIpRistriction',
              'autoAskForApproval',
              'ciAutoAskApproval',
              ...(hasRequestModule ? ['allowTechnicianToChangeDoNotDisturb'] : []),
            ]"
          />
        </MTabPane>
        <MTabPane v-if="hasRequestModule" key="request_preference" :tab="tc('request_preference')">
          <RequestPrefrencesForm
            v-if="currentTab === 'request_preference'"
            type="request_preference"
          />
        </MTabPane>
        <MTabPane
          v-if="hasAssetModule || hasCmdbModule"
          key="asset_preference"
          :tab="assetPreferenceTabTitle"
          class="flex flex-col h-100"
        >
          <AssetPrefrencesForm
            v-if="currentTab === 'asset_preference'"
            :type="assetPreferenceTabTitle"
            :available-fields="[
              'considerLastLoginAsUsedBy',
              'shouldFetchSoftwares',
              'changeStatusInAgentLessDiscovery',
              'changeStatusInAgentBasedDiscovery',
              'shouldOverrideAssetDisplayName',
              'assetBarcodePrefix',
              'assetMovementPrefix',
              'sharedFolderDetails',
              'fetchUsbPortDetails',
              'enableVMDiscoveryOnHyperV',
              'softwareAssetPrefix',
              'nonItAssetPrefix',
              'consumableAssetPrefix',
              'hardwareAssetPrefix',
              'barcodeGenerationStrategy',
              'changeAssetTypeInAgentLessDiscovery',
              'changeAssetTypeInAgentBasedDiscovery',
              'assetConfirmationByUser',
              'excludeArchivedAssetCiOnDiscovery',
              'assetTypeIds',
              'ciTypeIds',
              'acceptancePeriod',
              'acceptancePeriodTimeUnit',
              'reminderInterval',
              'reminderIntervalTimeUnit',
              'hardwareAssetStartingNumber',
              'softwareAssetStartingNumber',
              'nonItAssetStartingNumber',
              'consumableAssetStartingNumber',
              'hardwareAssetCurrentNumber',
              'softwareAssetCurrentNumber',
              'nonItAssetCurrentNumber',
              'consumableAssetCurrentNumber',
              'softwareAssetNameFormat',
              'hardwareAssetNameFormat',
              'shouldFetchAssetUsedDetails',
              'fetchAssetUsedDetailsDays',
              'changeCiStatusInAgentBasedDiscovery',
              'changeCiStatusInAgentLessDiscovery',
              'changeCiTypeInAgentBasedDiscovery',
              'changeCiTypeInAgentLessDiscovery',
              'overWriteCiDisplayName',
              'ciNameFormat',
              'assetRelationshipAutoRefreshInterval',
            ]"
          />
        </MTabPane>
        <MTabPane
          v-if="hasPurchaseModule"
          key="purchase_order_preference"
          :tab="t('purchase_order_preference')"
          class="flex flex-col h-100"
        >
          <PrefixPreferenceForm
            v-if="currentTab === 'purchase_order_preference'"
            :module-name="Constants.PURCHASE"
            type="purchase_order_preference"
          />
        </MTabPane>
        <MTabPane
          v-if="hasAssetModule || hasPatchModule"
          key="agent_preference"
          :tab="t('agent_preference')"
          class="flex flex-col h-100"
          ><AgentPreferenceForm v-if="currentTab === 'agent_preference'"
        /></MTabPane>
        <MTabPane
          key="survey_preference"
          :tab="tc('survey_preference')"
          class="flex flex-col h-100"
        >
          <SurveyPrefrencesForm
            v-if="currentTab === 'survey_preference'"
            type="survey_preference"
            :available-fields="['minQuestionsInSurvey', 'minAudienceSize']"
          />
        </MTabPane>
        <MTabPane
          v-if="hasProjectModule"
          key="project_preference"
          :tab="tc('project_preference')"
          class="flex flex-col h-100"
        >
          <ProjectPrefrencesForm
            v-if="currentTab === 'project_preference'"
            type="project_preference"
          />
        </MTabPane>
        <MTabPane key="application_settings" :tab="tc('application_settings')">
          <TenatPrefrencesForm
            v-if="currentTab === 'application_settings'"
            type="application_settings"
            :available-fields="[
              'baseUrl',
              'maxFileSizeAllowed',
              'enableApplicatonAccessibility',
              'fileExtensionAccessMode',
              'fileExtensionNames',
              'mimeTypeAccessMode',
              'mimeTypeNames',
              'saveRepliesConversationInDraft',
              'enableMobilePushNotification',
              'allowBiometricAuthentication',
              'enableFileXssValidation',
              'attachmentURLExpiryTimeInterval',
            ]"
          />
        </MTabPane>
        <MTabPane key="search_preference" :tab="t('search_preference')">
          <SearchPrefrencesForm
            v-if="currentTab === 'search_preference'"
            type="search_preference"
          />
        </MTabPane>
        <MTabPane v-if="hasTaskModule" key="task_preference" :tab="t('task_preference')">
          <TaskPreferencesForm v-if="currentTab === 'task_preference'" type="task_preference" />
        </MTabPane>
        <MTabPane
          v-if="hasContractModule"
          key="contract_preference"
          :tab="t('contract_preference')"
          class="flex flex-col h-100"
        >
          <PrefixPreferenceForm
            v-if="currentTab === 'contract_preference'"
            :module-name="Constants.CONTRACT"
            type="contract_preference"
          />
        </MTabPane>
      </MTab>
    </div>
  </AdminPage>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
import { useLicenseComputed } from '@/state/license/helpers'
import TenatPrefrencesForm from '../components/tenant-preferences-form.vue'
import RequestPrefrencesForm from '../components/request-preferences-form.vue'
import AssetPrefrencesForm from '../components/asset-preferences-form.vue'
import SurveyPrefrencesForm from '../components/survey-preferences-form.vue'
import ProjectPrefrencesForm from '../components/project-preferences-form.vue'
import AgentPreferenceForm from '../components/agent-preference-form.vue'
import PrefixPreferenceForm from '../components/prefix-preference-form.vue'
import SearchPrefrencesForm from '../components/search-preferences-form.vue'
import TaskPreferencesForm from '../components/task-preferences-form.vue'

defineOptions({ name: 'SystemPreference' })

const { t, tc } = useI18n()
const { availableModules } = useLicenseComputed()

const route = useRoute()

const currentTab = ref(route.query.tab || 'user_preference')
watch(
  () => route.query.tab,
  (tab) => {
    if (tab) currentTab.value = tab
  }
)

const assetPreferenceTabTitle = computed(() => {
  let text = ''
  if (hasAssetModule.value) {
    text = `${tc('asset')}`
  }
  if (hasAssetModule.value && hasCmdbModule.value) {
    text = `${text} /`
  }
  if (hasCmdbModule.value) {
    text = `${text} ${tc('cmdb')}`
  }
  text = `${text} ${tc('preference')}`
  return text
})

const hasRequestModule = computed(() => availableModules.value.indexOf(Constants.REQUEST) >= 0)
const hasAssetModule = computed(() => availableModules.value.indexOf(Constants.ASSET) >= 0)
const hasCmdbModule = computed(() => availableModules.value.indexOf(Constants.CMDB) >= 0)
const hasPatchModule = computed(() => availableModules.value.indexOf(Constants.PATCH) >= 0)
const hasProjectModule = computed(() => availableModules.value.indexOf(Constants.PROJECT) >= 0)
const hasPurchaseModule = computed(() => availableModules.value.indexOf(Constants.PURCHASE) >= 0)
const hasTaskModule = computed(() => availableModules.value.indexOf(Constants.TASK) >= 0)
const hasContractModule = computed(() => availableModules.value.indexOf(Constants.CONTRACT) >= 0)
</script>
