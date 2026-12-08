<template>
  <FlotoContentLoader :loading="loading">
    <FormRulesProvider
      v-if="
        resource.id &&
        [
          constants.REQUEST,
          constants.SERVICE_CATALOG,
          constants.PROBLEM,
          constants.CHANGE,
          constants.RELEASE,
        ].indexOf(resource.moduleName) >= 0
      "
      :key="resource.moduleName"
      :module-name="
        resource.moduleName === constants.SERVICE_CATALOG ? constants.REQUEST : resource.moduleName
      "
    >
      <TicketList
        :default-qualifications="resource.serverQualifications"
        :dashboard-module-name="
          resource.moduleName === constants.SERVICE_CATALOG
            ? constants.REQUEST
            : resource.moduleName
        "
        :back-link="backLink"
        :search-title="`${resource.name}${route.query.label ? ` : ${route.query.label}` : ''}`"
      />
    </FormRulesProvider>
    <AssetList
      v-if="
        resource.id &&
        [
          constants.ASSET,
          constants.ASSET_HARDWARE,
          constants.ASSET_SOFTWARE,
          constants.ASSET_NON_IT,
          constants.ASSET_CONSUMABLE,
          constants.CMDB,
        ].indexOf(resource.moduleName) >= 0
      "
      :default-qualifications="resource.serverQualifications"
      :dashboard-module-name="resource.orginalModuleName"
      :back-link="backLink"
      :search-title="`${resource.name}${route.query.label ? ` : ${route.query.label}` : ''}`"
    />
    <ProjectList
      v-if="resource.id && resource.moduleName === constants.PROJECT"
      :default-qualifications="resource.serverQualifications"
      :dashboard-module-name="resource.moduleName"
      :back-link="backLink"
      :search-title="`${resource.name}${route.query.label ? ` : ${route.query.label}` : ''}`"
    />
    <SoftwareLicenseList
      v-if="resource.id && resource.moduleName === constants.SOFTWARE_LICENSE"
      :default-qualifications="resource.serverQualifications"
      :dashboard-module-name="resource.moduleName"
      :back-link="backLink"
      :search-title="`${resource.name}${route.query.label ? ` : ${route.query.label}` : ''}`"
    />
    <ComputerList
      v-if="
        resource.id &&
        (resource.moduleName === constants.PATCH || resource.moduleName === constants.VULN) &&
        (resource.orginalModuleName === constants.ENDPOINT_VIEW ||
          (resource.moduleName === constants.VULN && resource.vulnType === constants.ENDPOINT_VIEW))
      "
      :default-qualifications="resource.serverQualifications"
      :dashboard-module-name="
        resource.moduleName === constants.PATCH &&
        resource.orginalModuleName === constants.ENDPOINT_VIEW
          ? constants.PATCH_COMPUTERS
          : resource.moduleName === constants.DEPLOYMENT &&
              resource.orginalModuleName === constants.ENDPOINT_VIEW
            ? constants.PACKAGES_COMPUTERS
            : resource.moduleName === constants.VULN &&
                resource.vulnType === constants.ENDPOINT_VIEW
              ? constants.VULN_ENDPOINT_SCOPE
              : resource.orginalModuleName
      "
      :back-link="backLink"
      :search-title="`${resource.name}${route.query.label ? ` : ${route.query.label}` : ''}`"
    />
    <PatchList
      v-if="
        resource.id &&
        resource.moduleName === constants.PATCH &&
        [constants.PATCH_REMOTE_DEPLOYMENT, constants.ENDPOINT_VIEW].indexOf(
          resource.orginalModuleName
        ) === -1 &&
        [constants.PATCH_REMOTE_DEPLOYMENT, constants.PATCH_VIEW, constants.ENDPOINT_VIEW].indexOf(
          resource.patchType
        ) >= 0
      "
      :default-qualifications="resource.serverQualifications"
      :dashboard-module-name="resource.moduleName"
      :back-link="backLink"
      :search-title="`${resource.name}${route.query.label ? ` : ${route.query.label}` : ''}`"
    />
    <MyTasksList
      v-if="resource.id && resource.moduleName === constants.TASK"
      :default-qualifications="resource.serverQualifications"
      :dashboard-module-name="resource.moduleName"
      :back-link="backLink"
      :search-title="`${resource.name}${route.query.label ? ` : ${route.query.label}` : ''}`"
      :is-widget-call="route.params.type === 'widget' ? true : false"
    />
    <RemoteDeploymentList
      v-if="
        resource.id &&
        ([
          constants.DEPLOYMENT,
          constants.PATCH_REMOTE_DEPLOYMENT,
          constants.PACKAGES_REMOTE_DEPLOYMENT,
          constants.REGISTRY_REMOTE_DEPLOYMENT,
        ].indexOf(resource.moduleName) >= 0 ||
          [constants.PACKAGES_REMOTE_DEPLOYMENT, constants.REGISTRY_REMOTE_DEPLOYMENT].indexOf(
            resource.remoteDeploymentType
          ) >= 0 ||
          ([constants.PATCH_REMOTE_DEPLOYMENT].indexOf(resource.orginalModuleName) >= 0 &&
            [
              constants.PATCH_REMOTE_DEPLOYMENT,
              constants.ENDPOINT_VIEW,
              constants.PATCH_VIEW,
            ].indexOf(resource.patchType) >= 0))
      "
      :default-qualifications="resource.serverQualifications"
      :dashboard-module-name="resource.orginalModuleName"
      :back-link="backLink"
      :search-title="`${resource.name}${route.query.label ? ` : ${route.query.label}` : ''}`"
    />
    <AssetConfigurationList
      v-if="
        resource.id &&
        [constants.ASSET_CONFIGURATION_DEPLOYMENT].indexOf(resource.remoteDeploymentType) >= 0
      "
      class="p-3"
      :allow-title="true"
      :default-qualifications="resource.serverQualifications"
      :dashboard-module-name="resource.orginalModuleName"
      :back-link="backLink"
      :module-name="constants.ASSET_CONFIGURATION"
      :search-title="`${resource.name}${route.query.label ? ` : ${route.query.label}` : ''}`"
    />
    <ContractList
      v-if="resource.id && resource.moduleName === constants.CONTRACT"
      :default-qualifications="resource.serverQualifications"
      :dashboard-module-name="resource.moduleName"
      :back-link="backLink"
      :search-title="`${resource.name}${route.query.label ? ` : ${route.query.label}` : ''}`"
    />
    <PurchaseList
      v-if="resource.id && resource.moduleName === constants.PURCHASE"
      :default-qualifications="resource.serverQualifications"
      :dashboard-module-name="resource.moduleName"
      :back-link="backLink"
      :search-title="`${resource.name}${route.query.label ? ` : ${route.query.label}` : ''}`"
    />
    <VulnerabilityList
      v-if="
        resource.id &&
        resource.moduleName === constants.VULN &&
        resource.vulnType === constants.CVE_VIEW
      "
      :default-qualifications="resource.serverQualifications"
      :dashboard-module-name="constants.CVE"
      :back-link="backLink"
      :search-title="`${resource.name}${route.query.label ? ` : ${route.query.label}` : ''}`"
    />
    <VulnEndpointScopeList
      v-if="
        resource.id &&
        resource.moduleName === constants.VULN &&
        resource.vulnType === constants.VULN_ENDPOINT_SCOPE_VIEW
      "
      :default-qualifications="resource.serverQualifications"
      :dashboard-module-name="constants.VULN_ENDPOINT_SCOPE"
      :back-link="backLink"
      :search-title="`${resource.name}${route.query.label ? ` : ${route.query.label}` : ''}`"
    />
    <OsDeploymentList
      v-if="resource.id && resource.moduleName === constants.OS_DEPLOYMENT"
      :default-qualifications="resource.serverQualifications"
      :dashboard-module-name="resource.moduleName"
      :back-link="backLink"
      :search-title="`${resource.name}${route.query.label ? ` : ${route.query.label}` : ''}`"
    />
    <FlotoLoadError
      v-if="error"
      :authorization-error="error.response && error.response.status === 403"
    >
      <MButton @click="getData">
        {{ t('reload') }}
      </MButton>
    </FlotoLoadError>
  </FlotoContentLoader>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import constants from '@constants'
import FormRulesProvider from '@/components/providers/form-rules-provider/form-rules-provider.vue'
import TicketList from '@/modules/ticket/views/list.vue'
import AssetList from '@/modules/asset/views/list.vue'
import ProjectList from '@/modules/project/views/list.vue'
import PatchList from '@/modules/patch/views/list.vue'
import SoftwareLicenseList from '@/modules/software-license/views/list.vue'
import ComputerList from '@/modules/computer/views/list.vue'
import MyTasksList from '@/modules/my-tasks/views/list.vue'
import RemoteDeploymentList from '@/modules/remote-deployment/views/list.vue'
import AssetConfigurationList from '@/modules/asset-management/views/asset-configuration/list.vue'
import ContractList from '@/modules/contracts/views/list.vue'
import PurchaseList from '@/modules/purchase/views/list.vue'
import VulnerabilityList from '@/modules/vulnerability/views/list.vue'
import VulnEndpointScopeList from '@/modules/vulnerability-endpoint-scope/views/list.vue'
import OsDeploymentList from '@/modules/os-deployment/views/deployment/list.vue'
import { useDashboardApi } from '../composables/useDashboardApi'
import { useInitKpiWidgetModule } from '../composables/useInitKpiWidgetModule'

const route = useRoute()
const router = useRouter()
const { t } = useI18n()

const { getKpiApi, getWidgetApi } = useDashboardApi()
const initKpiWidgetModule = useInitKpiWidgetModule()

const error = ref(null)
const resource = ref({})
const loading = ref(false)

const backLink = computed(() => {
  return { name: 'dashboard', params: route.params }
})

const getData = () => {
  error.value = null
  loading.value = true

  let fn
  if (route.params.type === 'kpi') {
    fn = getKpiApi
  }
  if (route.params.type === 'widget') {
    fn = getWidgetApi
  }

  fn(route.params.id)
    .then((r) => {
      // Retrieve localstorage data point qualifications
      const quals = localStorage.getItem('data-point-qualification')
      if (quals) {
        r.serverQualifications = JSON.parse(quals)
      }
      resource.value = Object.freeze(r)
      loading.value = false

      // Initialize the module data after resource is loaded
      initKpiWidgetModule(r.moduleName).catch((e) => {
        console.error('Failed to initialize module data:', e)
      })
    })
    .catch((e) => {
      if (e.response && e.response.status === 404) {
        return router.replace({ name: '404' })
      }
      error.value = e
      loading.value = false
    })
}

onMounted(() => {
  getData()
})
</script>
