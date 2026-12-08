<template>
  <FlotoCrudContainer
    ref="list"
    as-table
    prepend-new-item
    :default-item="defaultItem"
    :fetch-fn="getAgentNetworkScan"
    :delete-fn="deleteAgentNetworkScan"
    :create-fn="createAgentNetworkScan"
    :update-fn="updateAgentNetworkScan"
    :columns="tableColumns"
    @pageChange="bulkUpdateErrors = null"
    @form-hide="testProcessing = false"
  >
    <template v-slot:add-controls="{ create }">
      <MRow class="mb-4" :gutter="0">
        <MCol :size="12" class="m-align-button">
          <MButton variant="primary" @click="create">
            {{ t('create_agent_installation') }}
          </MButton>
        </MCol>
      </MRow>
    </template>
    <template v-slot:form-header="{ item }">
      {{
        t('value_agent_installation', {
          value: t(item.id ? 'edit' : 'create'),
        })
      }}
    </template>
    <template v-slot:form-items="{ item: agentNetworkScan, resetForm }">
      <AgentNetworkScanForm
        :form-data="agentNetworkScan"
        :reset-form="resetForm"
        :is-opted-agent-server-secure-communication="isOptedAgentServerSecureCommunication"
      />
    </template>
    <template v-slot:credentialProfileId="{ item }">
      <td class="text-ellipsis">
        <div class="flex">
          {{ getCredentialProfileName(item) }}
        </div>
      </td>
    </template>
    <template v-slot:before-list>
      <MRow v-if="bulkUpdateErrors?.length" :gutter="0" class="!mb-4">
        <MCol :size="12">
          <MAlert type="error" banner :show-icon="false" class="bulk-update-alert">
            <span class="ml-3 text-secondary-red">
              {{
                t('bulk_update_error', {
                  resource: tc(Constants.ASSET_HARDWARE, bulkUpdateErrors.length),
                })
              }}
            </span>
            <BulkUpdateErrorDrawer
              :module-name="Constants.ASSET_HARDWARE"
              :errors="bulkUpdateErrors"
            >
              <b
                class="text-underline ml-2 text-secondary-red inline-flex items-center whitespace-nowrap"
                style="text-decoration: underline"
              >
                <span>{{ t('view_error_details') }}</span>
                <MIcon name="chevron-right" class="ml-1" />
              </b>
            </BulkUpdateErrorDrawer>
            <template #close-btn>
              <MIcon name="times" @click="bulkUpdateErrors = null" />
            </template>
          </MAlert>
        </MCol>
      </MRow>
    </template>
    <template v-slot:form-actions="{ submit, cancel, item, processing, validate }">
      <MButton
        v-if="!isSaasApplication && item.fetchFromDomain"
        id="test-connection-btn"
        variant="primary"
        :loading="testProcessing"
        @click="() => validate().then((response) => response && testConnection(item))"
      >
        {{ __t('test_connection') }}
      </MButton>
      <MButton id="update-save-btn" :loading="processing" @click="submit">
        {{ t(item.id ? 'update' : 'save') }}
      </MButton>
      <MButton id="cancel-btn" variant="default" @click="cancel">
        {{ t('cancel') }}
      </MButton>
    </template>
    <template v-slot:name="{ item, edit }">
      <td class="resource-link">
        <FlotoAnchorLink @click="edit">
          {{ item.name }}
        </FlotoAnchorLink>
      </td>
    </template>
    <template v-slot:ipRangeType="{ item, edit }">
      <td class="resource-link">
        <FlotoAnchorLink
          :aria-label="`${item.ipRangeType ? __tc(item.ipRangeType) : tc('domain_network')}`"
          @click="edit"
        >
          <span v-if="item.ipRangeType"> {{ __tc(item.ipRangeType) }}</span>
          <span v-else> {{ tc('domain_network') }}</span>
        </FlotoAnchorLink>
      </td>
    </template>
    <template v-slot:createdBy="{ item }">
      <td class="text-ellipsis">
        <FlotoTechnicianPicker :model-value="item.createdBy" disabled />
        <small class="text-neutral pl-8">
          {{ datetime(item.createdAt, undefined, true) }}
        </small>
      </td>
    </template>
    <template v-slot:actions="{ item, remove, edit, refreshList }">
      <td class="text-ellipsis">
        <div class="flex justify-left items-center">
          <ExecuteInstallationAgentNetworkScan
            :handle-execute-installation="($event) => handleExecuteInstallation(item, 'install')"
          />
          <ExecuteUninstallationAgentNetworkScan
            :handle-execute-uninstallation="
              ($event) => handleExecuteInstallation(item, 'uninstall')
            "
          />
          <AgentActionMenu
            :item="item"
            :update-fn="edit"
            :delete-fn="remove"
            :resource-id="item.id"
            module-name="agent_installation"
            @refresh="refreshList"
            @bulk-update-error="handleBulkUpdateErrors"
          />
        </div>
      </td>
    </template>
  </FlotoCrudContainer>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Constants from '@/constants'
import { useLicenseComputed } from '@/state/license/helpers'
import { useNotifications } from '@/composables/useNotifications'
import datetime from '@/filters/datetime.js'
import BulkUpdateErrorDrawer from '@/modules/asset/components/bulk-update-error-drawer.vue'
import ExecuteInstallationAgentNetworkScan from './action-menu-items/execute-installation-agent-network-scan.vue'
import ExecuteUninstallationAgentNetworkScan from './action-menu-items/execute-uninstallation-agent-network-scan.vue'
import AgentActionMenu from './agent-network-action-menu.vue'
import AgentNetworkScanForm from './agent-network-scan-form.vue'
import {
  getAgentNetworkScanApi,
  deleteAgentNetworkScanApi,
  createAgentNetworkScanApi,
  updateAgentNetworkScanApi,
  executeInstallationAgentNetworkScanApi,
  testAgentDomainScanApi,
} from '../../api/agent-network-scan-api'
import { getCredentialProfileApi } from '../../api/discovery-agents-api'
import { uniqBy } from 'lodash-es'

defineOptions({ name: 'AgentNetworkScanList' })

const { t, tc, __t, __tc } = useI18n()
const { isSaasApplication } = useLicenseComputed()
const { errorNotification, successNotification } = useNotifications()

const props = defineProps({
  isOptedAgentServerSecureCommunication: {
    type: Boolean,
    default: false,
  },
})

const defaultItem = {
  ipRangeType: 'entire_network',
  hostResolutionType: 'static',
  addAssetToCmdb: true,
  pollerCommunication: false,
}

const list = ref(null)
const bulkUpdateErrors = ref(null)
const currentSelectedItemId = ref(null)
const searchTerm = ref('')
const testProcessing = ref(false)
const loadedCredentialProfile = ref([])

const tableColumns = computed(() => {
  return [
    { name: `${t('name')}`, key: 'name' },
    {
      name: `${__t('ip_range_type')}`,
      key: 'ipRangeType',
    },
    {
      name: `${__t('created_by')}`,
      key: 'createdBy',
    },
    {
      name: `${tc('agent_credential_profile')}`,
      key: 'credentialProfileId',
    },
    {
      name: `${tc('action', 2)}`,
      key: 'actions',
      width: '120px',
    },
  ]
})

const handleGetCredentialProfiles = (networkScanList) => {
  const credentialProfileIds = uniqBy(networkScanList.items.map((item) => item.credentialProfileId))

  const existingIds = loadedCredentialProfile.value.map((profile) => profile.id)

  const profilesToFetch = credentialProfileIds.filter((id) => existingIds.indexOf(id) === -1)

  if (profilesToFetch.length) {
    getAgentCredentialProfiles(profilesToFetch)
  }
}

const getCredentialProfileName = (item) => {
  if (item.credentialProfileId && loadedCredentialProfile.value.length) {
    const found = loadedCredentialProfile.value.find((t) => t.id === item.credentialProfileId)
    return (found || {}).name || '---'
  }
  return '---'
}

const testConnection = (data) => {
  testProcessing.value = true
  testFn({
    domainNetworkRest: data,
  }).finally(() => (testProcessing.value = false))
}

const testFn = (data) => {
  return testAgentDomainScanApi(data).then((response) => {
    if (!response.discovered) {
      errorNotification({
        message: t('no_data_message'),
        description: response.errorMsg || '---',
      })
    } else if (response.discovered) {
      successNotification({
        message: __t('connection_success'),
      })
    }
  })
}

const getAgentCredentialProfiles = (ids) => {
  getCredentialProfileApi({ ids }, Constants.AGENT).then(
    ({ items }) =>
      (loadedCredentialProfile.value = [
        ...loadedCredentialProfile.value,
        ...items.map((t) => ({
          ...t,
          text: t.text || t.name,
          key: t.id,
        })),
      ])
  )
}

const getAgentNetworkScan = (limit, offset) => {
  return getAgentNetworkScanApi({}, limit, offset).then((response) => {
    handleGetCredentialProfiles(response)
    return response
  })
}

const deleteAgentNetworkScan = ({ id }) => {
  return deleteAgentNetworkScanApi(id)
}

const createAgentNetworkScan = (data) => {
  const requestData = { ...data, enabled: true }
  return createAgentNetworkScanApi(requestData).then(() => refresh())
}

const updateAgentNetworkScan = (data) => {
  return updateAgentNetworkScanApi(data).then(() => refresh())
}

const handleExecuteInstallation = (item, action) => {
  return executeInstallationAgentNetworkScanApi(item.id, action)
}

const refresh = () => {
  list.value?.refresh()
}

const handleBulkUpdateErrors = (errors) => {
  bulkUpdateErrors.value = errors
}

defineExpose({ refresh })
</script>
