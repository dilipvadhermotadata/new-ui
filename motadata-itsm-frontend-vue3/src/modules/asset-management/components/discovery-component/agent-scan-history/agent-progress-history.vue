<template>
  <div class="flex flex-col flex-1">
    <MRow>
      <MCol :size="12" class="!flex progress-history">
        <template v-for="node in agentPlatformMapData" :key="node.type">
          <CountBoxNode
            :box-node="node"
            :active-node="activeNode"
            :style="{ margin: '0 8px' }"
            :title="node.title"
            :count-total="node.type === 'count' ? item[`${node.totalParamName}`] : undefined"
            :count-success="item[`${node.successParamName}`]"
            :count-failed="item[`${node.failParamName}`]"
            @select-node="handleSelect"
          />
        </template>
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
      <template v-slot:errorLog="{ item: progress }">
        <td class="text-ellipsis">
          <div v-for="(error, index) in progress.errorLog" :key="index">
            <MTooltip>
              <template v-slot:trigger> {{ index + 1 }}. {{ error }} </template>
              {{ index + 1 }}. {{ error }}
            </MTooltip>
          </div>
        </td>
      </template>
      <template v-slot:status="{ item: listItem }">
        <td class="text-ellipsis">
          <template v-if="listItem.status">
            <MIcon name="check" class="text-secondary-green" size="lg" />
          </template>
          <template v-else>
            <MIcon name="times" class="text-secondary-red" size="lg" />
          </template>
        </td>
      </template>
      <template v-slot:platform="{ item: listItem }">
        <td class="text-ellipsis">
          {{
            listItem.platform
              ? (agentOsPlatformData.find((o) => o.key === listItem.platform) || {}).text
              : '---'
          }}
        </td>
      </template>
      <template v-slot:arch="{ item: listItem }">
        <td class="text-ellipsis">
          {{
            listItem.arch
              ? (architectureData.find((o) => o.key === listItem.arch) || {}).text
              : '---'
          }}
        </td>
      </template>
      <template v-slot:form> </template>
    </FlotoCrudContainer>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { agentOsPlatformOptions } from '@/modules/asset-management/helpers/option-map.js'
import { agentPlatformMap } from '@/modules/asset-management/helpers/agent-platform-count-map.js'
import { architectureOptions } from '@/modules/computer/helpers/options-map.js'
import CountBoxNode from '../discovery-service/count-box-node.vue'
import { getDiscoveryProgressHistoryApi } from '@/modules/asset-management/api/agent-discovery-progress-api.js'

defineOptions({ name: 'AgentProgressHistory' })

const { t, tc, __tc } = useI18n()

const props = defineProps({
  item: {
    type: Object,
    default() {
      return {}
    },
  },
})

const agentPlatformMapData = agentPlatformMap()
const agentOsPlatformData = agentOsPlatformOptions()
const architectureData = architectureOptions()

const tableColumns = [
  {
    name: `${__tc('ip_address')}`,
    key: 'ipAddress',
  },
  {
    name: `${tc('status')}`,
    key: 'status',
  },
  {
    name: `${tc('platform')}`,
    key: 'platform',
  },
  {
    name: `${tc('os_name')}`,
    key: 'osName',
  },
  {
    name: `${tc('architecture')}`,
    key: 'arch',
  },
  {
    name: `${tc('error')}`,
    key: 'errorLog',
  },
]

const searchTerm = ref('')
const activeNode = ref({
  type: 'count',
  status: undefined,
})

const listRef = ref(null)

function handleSelect(node) {
  activeNode.value = node
  refresh()
}

function getDiscoveryProgressHistory(limit, offset) {
  if (props.item.id) {
    return getDiscoveryProgressHistoryApi(
      props.item.id,
      {
        ipAddress: searchTerm.value,
        ...(activeNode.value.type !== 'count'
          ? {
              status: activeNode.value.status,
              platform: activeNode.value.type,
            }
          : {
              ...(activeNode.value.status !== undefined ? { status: activeNode.value.status } : {}),
            }),
      },
      limit,
      offset
    )
  }
  return Promise.resolve()
}

function refresh() {
  listRef.value.refresh()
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
