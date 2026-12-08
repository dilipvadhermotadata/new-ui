<template>
  <MRow>
    <MCol :size="6">
      <FlotoFormItem
        id="name-input"
        v-model="report.name"
        :label="t('name')"
        :placeholder="t('name')"
        rules="required|subject"
      />
    </MCol>
    <MCol :size="6">
      <FlotoFormItem
        v-model="report.moduleName"
        id="module-picker"
        :label="t('module')"
        rules="required"
      >
        <FlotoModuleSelector
          v-model="report.moduleName"
          :disabled="Boolean(report.id) || Boolean(reportCloneId)"
          as-dropdown
          confirm
          :available-modules="reportAvailableModules"
        />
      </FlotoFormItem>
    </MCol>
    <MCol v-if="enableMsp && showCompanyPicker" :size="6">
      <FlotoFormItem id="company-picker" v-model="report.companyId" :label="t('company')">
        <CompanyPicker v-model="report.companyId" as-input :disabled="disabled" />
      </FlotoFormItem>
    </MCol>
    <MCol
      v-if="
        [
          constants.ASSET_HARDWARE,
          constants.ASSET_SOFTWARE,
          constants.ASSET_NON_IT,
          constants.ASSET_CONSUMABLE,
          constants.ASSET,
        ].indexOf(report.moduleName) >= 0
      "
      :size="6"
    >
      <FlotoFormItem
        id="asset-type-picker"
        v-model="report.assetTypeId"
        :label="tc('asset_type')"
        rules="required|nonzero"
      >
        <FlotoAssetTypePicker
          v-model="report.assetTypeId"
          mandatory
          :system-name="getAssetTypeSystemName[report.moduleName]"
          :available-asset-type="getAssetTypeSystemName[report.moduleName]"
          :disabled="Boolean(report.id) && !reportCloneId"
          as-input
        />
      </FlotoFormItem>
    </MCol>
    <MCol v-if="[constants.CMDB].indexOf(report.moduleName) >= 0" :size="6">
      <FlotoFormItem
        id="ci-type-picker"
        v-model="report.ciTypeId"
        :label="tc('ci_type')"
        rules="required|nonzero"
      >
        <FlotoCITypePicker
          v-model="report.ciTypeId"
          mandatory
          :disabled="Boolean(report.id) && !reportCloneId"
          as-input
        />
      </FlotoFormItem>
    </MCol>
    <MCol v-if="report.moduleName === constants.PATCH" :size="6">
      <FlotoFormItem
        id="view-type-picker"
        v-model="report.patchType"
        :label="`${t('view_type')}`"
        rules="required"
      >
        <FlotoDropdownPicker
          v-model="report.patchType"
          :options="patchViewTypeOptionsComputed"
          :disabled="Boolean(report.id) && !reportCloneId"
          as-input
          :allow-clear="false"
        />
      </FlotoFormItem>
    </MCol>
    <MCol v-if="report.moduleName === constants.AGENT" :size="6">
      <FlotoFormItem
        id="view-type-picker"
        v-model="report.agentType"
        :label="`${t('view_type')}`"
        rules="required"
      >
        <FlotoDropdownPicker
          v-model="report.agentType"
          :options="agentViewTypeOptionsComputed"
          :disabled="Boolean(report.id) && !reportCloneId"
          as-input
          :allow-clear="false"
        />
      </FlotoFormItem>
    </MCol>
    <MCol v-if="report.moduleName === constants.VULN" :size="6">
      <FlotoFormItem
        id="view-type-picker"
        v-model="report.vulnType"
        :label="`${t('view_type')}`"
        rules="required"
      >
        <FlotoDropdownPicker
          v-model="report.vulnType"
          :options="vulnViewTypeOptionsComputed"
          :disabled="Boolean(report.id) && !reportCloneId"
          as-input
          :allow-clear="false"
        />
      </FlotoFormItem>
    </MCol>
    <MCol v-if="report.agentType === 'agent'" :size="6">
      <FlotoFormItem
        id="defined-property-type-picker"
        v-model="report.definedPropertyType"
        :label="`${t('agent_type')}`"
        rules="required"
      >
        <FlotoDropdownPicker
          v-model="report.definedPropertyType"
          :options="agentTypeOptionsComputed"
          :disabled="Boolean(report.id) && !reportCloneId"
          as-input
          :allow-clear="false"
        />
      </FlotoFormItem>
    </MCol>
    <MCol v-if="report.moduleName === constants.REMOTE_DEPLOYMENT" :size="6">
      <FlotoFormItem
        id="configuration-picker"
        v-model="report.remoteDeploymentType"
        :label="`${tc('configuration')}`"
        rules="required"
      >
        <FlotoDropdownPicker
          v-model="report.remoteDeploymentType"
          :options="deploymentConfigurationTypeOptionsComputed"
          :disabled="Boolean(report.id) && !reportCloneId"
          as-input
          :allow-clear="false"
        />
      </FlotoFormItem>
    </MCol>
    <MCol v-if="report.moduleName === constants.SERVICE_CATALOG" :size="6">
      <FlotoFormItem
        id="service-catalog-picker"
        v-model="report.serviceCatalogId"
        :label="tc('service_catalog')"
        rules="required"
      >
        <ServiceCatalogPicker
          v-model="report.serviceCatalogId"
          :disabled="Boolean(report.id) && !reportCloneId"
          as-input
        />
      </FlotoFormItem>
    </MCol>
    <MCol :size="6">
      <FlotoFormItem
        id="type-picker"
        v-model="report.reportType"
        :label="t('type')"
        rules="required"
      >
        <FlotoDropdownPicker
          v-model="report.reportType"
          :disabled="Boolean(report.id) && !reportCloneId"
          :options="reportTypeOptionsComputed"
          :allow-clear="false"
          as-input
        />
      </FlotoFormItem>
    </MCol>
    <MCol :size="6">
      <FlotoFormItem
        id="report-access-level-picker"
        rules="required|nonzero"
        :label="`${t('report_access_level')}`"
        v-model="report.reportAccessLevel"
      >
        <ReportAccessLevelPicker
          v-model="report.reportAccessLevel"
          :disabled="isAccessLevelDisabled"
          as-input
        />
      </FlotoFormItem>
    </MCol>
    <MCol v-if="report.reportAccessLevel === 'restricted'" :size="6">
      <FlotoFormItem
        id="technician-group-access-level-picker"
        :label="`${t('technician_group_access_level')}`"
        v-model="report.technicianGroups"
      >
        <FlotoTechnicianGroupPicker
          v-model="report.technicianGroups"
          multiple
          as-input
          :disabled="disabled && !isSuperAdmin"
        />
      </FlotoFormItem>
    </MCol>
    <MCol v-if="report.reportAccessLevel === 'restricted'" :size="6">
      <FlotoFormItem
        id="technician-access-level-picker"
        :label="`${t('technician_access_level')}`"
        v-model="report.technicians"
      >
        <FlotoTechnicianPicker
          v-model="report.technicians"
          multiple
          as-input
          :additional-options="cxoUsers"
          :disabled="disabled && !isSuperAdmin"
        />
      </FlotoFormItem>
    </MCol>
    <MCol v-if="report.reportType === 'query'" :size="6">
      <FlotoFormItem
        id="report-type"
        :label="__tc('is_date_filter_supported')"
        :placeholder="__tc('is_date_filter_supported')"
      >
        <MSwitch v-model="report.dateFilterSupported" size="small" />
      </FlotoFormItem>
    </MCol>
    <MCol :size="6">
      <FlotoFormItem
        v-if="report.reportType === 'plugin'"
        v-model="report.pluginIdentifier"
        id="plugin-identifier-picker"
        :label="`${__t('plugin_identifier')}`"
        rules="required"
      >
        <ReportPluginPicker
          v-model="report.pluginIdentifier"
          as-input
          mandatory-selection
          :disabled="disabled"
        />
      </FlotoFormItem>
    </MCol>
    <MCol :size="12">
      <FlotoFormItem
        id="description-input"
        v-model="report.description"
        :label="t('description')"
        :placeholder="t('description')"
        type="textarea"
        :rows="4"
        rules="description"
      />
    </MCol>
    <MCol v-if="report.reportType === 'query'" :size="12">
      <FlotoFormItem
        id="query-input"
        v-model="report.customQuery"
        :label="__tc('query')"
        rules="required"
      >
        <div class="custom-query-content">
          <CodeEditor
            id="code-editor"
            v-model="report.customQuery"
            :options="{
              mode: 'text/x-mysql',
              placeholder: __tc('query'),
            }"
            class="h-96 w-full"
          />
        </div>
      </FlotoFormItem>
    </MCol>
  </MRow>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useInitConditionGroup } from '@/composables/useInitConditionGroup'
import { useAuthComputed } from '@/state/auth/helpers'
import { useMspConfigComputed } from '@/state/msp-config/helpers'
import { getModuleType } from '../../helpers/module-initializers'
import CompanyPicker from '@components/data-picker/company-picker.vue'
import ServiceCatalogPicker from '@components/data-picker/service-catalog-picker.vue'
import ReportPluginPicker from '@components/data-picker/report-plugin-picker.vue'
import CodeEditor from '@components/code-editor.vue'
import ReportAccessLevelPicker from '../report-access-level-picker.vue'
import { reportTypeOptions } from '../../helpers/report-types'
import { patchViewTypeOptions } from '../../helpers/patch-view-type'
import { agentViewTypeOptions } from '../../helpers/agent-view-type'
import { agentTypeOptions } from '../../helpers/agent-types'
import { vulnViewTypeOptions } from '../../helpers/vuln-view-type'
import { deploymentConfigurationTypeOptions } from '../../helpers/deployment-configuration-type'
import { reportAvailableModules } from '../../helpers/report-available-modules'
import { getAssetTypeSystemName } from '@modules/asset/helpers/asset-type'
import { getUsersApi } from '@modules/users/users-api'
import { transformTechnicianPickerOptions } from '@data/user'
import constants from '@constants'

defineOptions({ name: 'BasicDetails' })
const deploymentConfigurationTypeOptionsComputed = ref(deploymentConfigurationTypeOptions())
const patchViewTypeOptionsComputed = ref(patchViewTypeOptions())
const agentViewTypeOptionsComputed = ref(agentViewTypeOptions())
const vulnViewTypeOptionsComputed = computed(() => vulnViewTypeOptions())
const agentTypeOptionsComputed = ref(agentTypeOptions())

const { t, tc, __t, __tc } = useI18n()
const { user } = useAuthComputed()
const { enableMsp } = useMspConfigComputed()

const companySupportedModules = [
  constants.REQUEST,
  constants.SERVICE_CATALOG,
  constants.PROBLEM,
  constants.CHANGE,
  constants.RELEASE,
  constants.ASSET,
  constants.ASSET_HARDWARE,
  constants.ASSET_SOFTWARE,
  constants.ASSET_NON_IT,
  constants.ASSET_CONSUMABLE,
  constants.CMDB,
  constants.KNOWLEDGE,
]

// Initialize the module composable
const initConditionGroup = useInitConditionGroup()

const props = defineProps({
  modelValue: { type: Object, required: true },
  disabled: { type: Boolean, default: false },
  reportCloneId: { type: Number, default: undefined },
})

const emit = defineEmits(['update:model-value', 'cxoUsers'])

const cxoUsers = ref([])

const report = computed({
  get() {
    return props.modelValue
  },
  set(value) {
    emit('update:model-value', value)
  },
})

const showCompanyPicker = computed(
  () => companySupportedModules.indexOf(report.value.moduleName) >= 0
)

const isSuperAdmin = computed(() => user.value?.isSuperAdmin)

// Capture initial access state (snapshot when report loads) to prevent
// the user from getting locked out when they change reportAccessLevel
const initialHasReportAccess = ref(false)

watch(
  [() => report.value.id, () => user.value?.id],
  ([reportId, userId]) => {
    if (!reportId || !userId) {
      initialHasReportAccess.value = false
      return
    }
    const isOwner = report.value.owner === userId
    const isPublic = report.value.reportAccessLevel === 'public'
    const isInTechnicians =
      Array.isArray(report.value.technicians) && report.value.technicians.includes(userId)
    initialHasReportAccess.value = isOwner || isPublic || isInTechnicians
  },
  { immediate: true }
)

const isAccessLevelDisabled = computed(() => {
  // In create mode (no id), always enabled
  if (!report.value.id) {
    return false
  }
  // Superadmin can always change
  if (isSuperAdmin.value) {
    return false
  }
  // OOB report + non-superadmin → DISABLED (regardless of access level)
  // canEdit is set to updatebleOob from the server - false means OOB report
  if (!report.value.canEdit) {
    return true
  }
  // Non-OOB report: enabled only if user had initial access
  return !initialHasReportAccess.value
})

const reportTypeOptionsComputed = computed(() => {
  let options = reportTypeOptions.map((o) => ({
    ...o,
    text: `${__t(o.text)}`,
  }))
  if (report.value.moduleName === constants.CONTRACT) {
    options = options.filter((o) => o.key !== 'summary')
  }
  return options
})

// Watch for module changes and initialize accordingly
watch(
  () => report.value.moduleName,
  async (newModuleName, oldModuleName) => {
    if (newModuleName && newModuleName !== oldModuleName) {
      try {
        const moduleType = getModuleType(newModuleName)
        console.log(`Module changed to ${moduleType}: ${newModuleName}`)
        await initConditionGroup(newModuleName)
      } catch (error) {
        console.error('Failed to initialize module:', error)
      }
    }
  },
  { immediate: true }
)

onMounted(() => {
  getUsers()
})

function getUsers() {
  const filter = {
    onlyCxoUser: true,
  }
  return getUsersApi('technician', filter, {}, undefined, undefined).then((data) => {
    const users = (data.items || []).map(transformTechnicianPickerOptions)
    cxoUsers.value = users
    emit('cxoUsers', users)
  })
}
</script>
<style lang="less">
.custom-query-content :deep(.cm-editor) {
  height: 20vh;
}
</style>
