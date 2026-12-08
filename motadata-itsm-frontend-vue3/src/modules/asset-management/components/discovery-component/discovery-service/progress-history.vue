<template>
  <div class="flex flex-col flex-1">
    <MRow>
      <MCol :size="12" class="!flex progress-history">
        <template v-for="node in discoveryProgressHistoryFilteredMap" :key="node.type">
          <CountBoxNode
            v-if="['assetsCount', 'pingableAssetsCount'].indexOf(node.type) >= 0"
            :box-node="node"
            :active-node="activeNode"
            :style="{ margin: '0 8px' }"
            :title="node.title"
            :count-total="node.totalParamName"
            :count-failed="node.failParamName"
            :count-success="node.successParamName"
            @select-node="handleSelect"
          />
        </template>
        <template
          v-if="
            item.scanPurpose !== 'ping_available_asset' &&
            item.networkScanType !== 'chrome_os_network' &&
            item.authPreference === Constants.CREDENTIAL_BASED
          "
        >
          <BoxNode
            v-if="item.networkScanType !== 'cloud_network'"
            :style="{ width: '14%', margin: '0 5px' }"
            :title="t('discovered_windows_value', { value: assetCiTitle })"
            :count="item.windowsAssets"
          />
          <BoxNode
            v-if="['sccm_network', 'cloud_network'].indexOf(item.networkScanType) === -1"
            :style="{ width: '14%', margin: '0 5px' }"
            :title="t('discovered_linux_value', { value: assetCiTitle })"
            :count="item.linuxAssets"
          />
          <BoxNode
            v-if="['sccm_network', 'cloud_network'].indexOf(item.networkScanType) === -1"
            :style="{ width: '14%', margin: '0 5px' }"
            :title="t('discovered_snmp_value', { value: assetCiTitle })"
            :count="item.snmpAssets"
          />
          <BoxNode
            v-if="['sccm_network', 'cloud_network'].indexOf(item.networkScanType) === -1"
            :style="{ width: '14%', margin: '0 5px' }"
            :title="`${__tc('discovered_vm_host')}`"
            :count="item.vmwareAssets"
          />
        </template>
        <BoxNode
          v-if="item.networkScanType === 'cloud_network' && item.cloudType === 'aws'"
          :style="{ width: '14%', margin: '0 5px' }"
          :title="`${tc('aws_database')} ${assetCiTitle}`"
          :count="item.awsDatabaseAssets"
        />
        <BoxNode
          v-if="item.networkScanType === 'cloud_network' && item.cloudType === 'aws'"
          :style="{ width: '14%', margin: '0 5px' }"
          :title="`${tc('aws_ec2')} ${assetCiTitle}`"
          :count="item.awsEc2Assets"
        />
        <BoxNode
          v-if="item.networkScanType === 'cloud_network' && item.cloudType === 'aws'"
          :style="{ width: '14%', margin: '0 5px' }"
          :title="`${tc('aws_s3')} ${assetCiTitle}`"
          :count="item.awsS3Assets"
        />
        <BoxNode
          v-if="item.networkScanType === 'cloud_network' && item.cloudType === 'azure'"
          :style="{ width: '14%', margin: '0 5px' }"
          :title="`${tc('azure_database')} ${assetCiTitle}`"
          :count="item.azureDatabaseAssets"
        />
        <BoxNode
          v-if="item.networkScanType === 'cloud_network' && item.cloudType === 'azure'"
          :style="{ width: '14%', margin: '0 5px' }"
          :title="`${tc('azure_storage')} ${assetCiTitle}`"
          :count="item.azureStorageAssets"
        />
        <BoxNode
          v-if="item.networkScanType === 'cloud_network' && item.cloudType === 'azure'"
          :style="{ width: '14%', margin: '0 5px' }"
          :title="`${tc('azure_vm')} ${assetCiTitle}`"
          :count="item.azureVmAssets"
        />
      </MCol>
    </MRow>
    <MDivider v-if="item.id" />
    <!-- ip address list history -->
    <FlotoCrudContainer
      v-if="item.id"
      ref="listRef"
      as-table
      :fetch-fn="getDiscoveryProgressHistory"
      :columns="tableColumns"
    >
      <template v-slot:add-controls="{ refreshList }">
        <MRow class="mb-4" :gutter="0">
          <MCol :size="6">
            <MInput
              v-model="searchTerm"
              class="search-box"
              :placeholder="t('search')"
              @enterKey="refreshList"
            >
              <template v-slot:prefix>
                <MIcon name="search" />
              </template>
            </MInput>
          </MCol>
        </MRow>
      </template>
      <template v-slot:ping="{ item: progress }">
        <td class="text-ellipsis">
          <template v-if="progress.ping">
            <MIcon name="check" class="text-secondary-green" size="lg" />
          </template>
          <template v-else>
            <MIcon name="times" class="text-secondary-red" size="lg" />
          </template>
        </td>
      </template>
      <template v-slot:name="{ item: progress }">
        <td class="text-ellipsis">
          {{ progress.name ? tc(progress.name) : '' }}
        </td>
      </template>
      <template v-slot:awsServiceType="{ item: progress }">
        <td class="text-ellipsis">
          {{ progress.awsServiceType ? tc(progress.awsServiceType) : '' }}
        </td>
      </template>
      <template v-slot:azureServiceType="{ item: progress }">
        <td class="text-ellipsis">
          {{
            ['azure_sql_database', 'azure_postgres_sql_database', 'azure_my_sql_database'].indexOf(
              progress.azureServiceType
            ) >= 0
              ? tc('azure_database')
              : progress.azureServiceType
              ? tc(progress.azureServiceType)
              : ''
          }}
        </td>
      </template>
      <template v-slot:errorLog="{ item: progress }">
        <td>
          <div v-for="(error, index) in progress.errorLog" :key="index">
            <MTooltip>
              <template v-slot:trigger> {{ index + 1 }}. {{ error }} </template>
              {{ index + 1 }}. {{ error }}
            </MTooltip>
          </div>
        </td>
      </template>
      <template v-slot:discovered="{ item: progress }">
        <td class="text-ellipsis">
          <template v-if="progress.discovered">
            <MIcon name="check" class="text-secondary-green" size="lg" />
          </template>
          <template v-else>
            <MIcon name="times" class="text-secondary-red" size="lg" />
          </template>
        </td>
      </template>
      <template v-slot:form> </template>
    </FlotoCrudContainer>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Constants from '@/constants'
import BoxNode from '@/modules/asset-management/components/discovery-component/discovery-service/box-node.vue'
import CountBoxNode from './count-box-node.vue'
import { discoveryProgressHistoryMap } from '../../../helpers/discovery-progress-history-map'
import { getDiscoveryProgressHistoryApi } from '@/modules/asset-management/api/discovery-progress-api'

defineOptions({ name: 'ProgressHistory' })

const { t, tc, __tc } = useI18n()

const props = defineProps({
  item: {
    type: Object,
    default() {
      return {}
    },
  },
  assetCiTitle: {
    type: String,
    default: '',
  },
})

const listRef = ref(null)
const searchTerm = ref('')
const activeNode = ref({
  type: 'assetsCount',
  status: undefined,
})

const discoveryProgressHistoryMapData = discoveryProgressHistoryMap(props.item, props.assetCiTitle)

const tableColumns = [
  ...(props.item.networkScanType === 'chrome_os_network'
    ? [
        {
          name: `${props.assetCiTitle} ${tc('name')}`,
          key: 'name',
        },
      ]
    : []),
  ...(props.item.networkScanType === 'cloud_network'
    ? [
        {
          name: t('cloud_value_name', { value: props.assetCiTitle }),
          key: 'cloudAssetName',
        },
      ]
    : []),
  ...(props.item.networkScanType !== 'chrome_os_network' &&
  props.item.networkScanType !== 'cloud_network'
    ? [
        {
          name: `${__tc('ip_address')}`,
          key: 'ipAddress',
        },
      ]
    : []),

  ...(props.item.networkScanType !== 'sccm_network' &&
  props.item.networkScanType !== 'cloud_network' &&
  props.item.networkScanType !== 'chrome_os_network'
    ? [
        {
          name: `${__tc('ping')}`,
          key: 'ping',
        },
      ]
    : []),
  ...(props.item.networkScanType === 'cloud_network'
    ? [
        {
          name: `${props.assetCiTitle} ${tc('type')}`,
          key: props.item.cloudType === 'aws' ? 'awsServiceType' : 'azureServiceType',
        },
      ]
    : []),
  ...(props.item.networkScanType === 'sccm_network'
    ? [
        {
          name: `${__tc('resource_id')}`,
          key: 'resourceId',
        },
      ]
    : []),
  {
    name: `${__tc('discovered')} ${props.assetCiTitle}`,
    key: 'discovered',
  },
  {
    name: `${props.assetCiTitle} ${tc('id')}`,
    key: 'assetName',
  },
  {
    name: `${tc('error')}`,
    key: 'errorLog',
    width: '500px',
  },
]

const discoveryProgressHistoryFilteredMap = computed(() => {
  return discoveryProgressHistoryMapData.filter((q) => q.isQualified)
})

function handleSelect(node) {
  activeNode.value = node
  refresh()
}

function refresh() {
  listRef.value.refresh()
}

function getQualifications() {
  const type = activeNode.value.type
  const status = activeNode.value.status
  switch (type) {
    case 'assetsCount':
      return status === undefined ? {} : { discovered: status }
    case 'pingableAssetsCount':
      return { ping: status }
    default:
      return {}
  }
}

function getDiscoveryProgressHistory(limit, offset) {
  const qualifications = getQualifications()
  if (props.item.id) {
    return getDiscoveryProgressHistoryApi(
      props.item.id,
      {
        ...(props.item.networkScanType === Constants.CLOUD_NETWORK
          ? { cloudAssetName: searchTerm.value }
          : { ipAddress: searchTerm.value }),
        ...qualifications,
      },
      limit,
      offset
    )
  }
  return Promise.resolve()
}
</script>

<style lang="less">
.progress-history {
  .ant-card-head-title {
    overflow: unset !important;
    text-overflow: unset !important;
    white-space: unset !important;
  }
}
</style>
