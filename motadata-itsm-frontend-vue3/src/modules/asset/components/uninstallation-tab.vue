<template>
  <FlotoCrudContainer
    ref="list"
    as-table
    prepend-new-item
    :fetch-fn="fetchUninstall"
    :delete-fn="updateUninstall"
    :columns="tableColumns"
  >
    <template #add-controls="{ create, refreshList }">
      <MRow :gutter="0" class="items-center">
        <MCol :size="12" class="flex items-center mb-4">
          <div class="flex-1">
            <FlotoSearchBar
              ref="searchBar"
              :allow-keywords="false"
              :allow-save-search="false"
              :persist-criteria="false"
              :available-asset-type="getAssetTypeSystemNameData[constants.ASSET_HARDWARE]"
              :module-name="constants.SOFTWARE_UNINSTALLTION_TASK"
              @change="applyCriteria($event, refreshList)"
            />
          </div>
        </MCol>
      </MRow>
    </template>
    <template #assetName="{ item }">
      <td class="text-ellipsis">
        <ResourceListTitle
          :name="item.assetName"
          open-in-new-tab
          :link="
            modulesStore.getModuleRoute('asset', 'view', {
              params: {
                id: item.assetId,
                assetType: constants.ASSET_HARDWARE,
              },
            })
          "
        />
      </td>
    </template>
    <template #assetTypeId="{ item }">
      <td class="text-ellipsis">
        <div class="flex">
          <AssetTypeIcon :asset-type-id="item.assetTypeId" size="md" class="mr-2" />
          <FlotoAssetTypePicker :model-value="item.assetTypeId" disabled placeholder="---" />
        </div>
      </td>
    </template>
    <template #result="{ item }">
      <td>
        <span v-if="!item.result">---</span>
        <span v-else-if="item.result.length <= 25">{{ item.result }}</span>
        <span v-else>
          {{ item.result.slice(0, 25) }}...
          <a class="text-primary cursor-pointer ml-1" @click="openResultLog(item)">
            {{ t('read_more') }}
          </a>
        </span>
      </td>
    </template>
    <template #assignedUserIds="{ item }">
      <td class="text-ellipsis">
        <span v-if="(item.assignedUserIds || []).length === 0">---</span>
        <span v-else>
          <FlotoUserDrawer v-for="userId in item.assignedUserIds" :key="userId" :user-id="userId"
        /></span>
      </td>
    </template>
    <template #createdTime="{ item }">
      <td class="text-ellipsis">
        <span v-if="item.createdTime === 0">---</span>
        <span v-else>{{ datetime(item.createdTime) }}</span>
      </td>
    </template>
    <template #uninstallationDate="{ item }">
      <td class="text-ellipsis">
        <span v-if="item.uninstallationDate === 0">---</span>
        <span v-else>{{ datetime(item.uninstallationDate) }}</span>
      </td>
    </template>
    <template #unistalltationTimeBy="{ item }">
      <td class="text-ellipsis">
        <span v-if="item.unistalltationTimeBy === 0">---</span>
        <span v-else>{{ datetime(item.unistalltationTimeBy) }}</span>
      </td>
    </template>
    <template #status="{ item }">
      <td class="text-ellipsis">
        {{
          item.status
            ? (softwareUninstallationTaskStatusOptionsData.find((i) => i.key === item.status) || {})
                .text
            : ''
        }}
      </td>
    </template>
    <template #actions="{ item, remove }">
      <td class="text-ellipsis">
        <FlotoDeleteBtn
          :class="{ invisible: item.status !== 'detected' }"
          :message="
            t('confirm_cancel', {
              resource: `${t('uninstall_software')}`,
            })
          "
          @confirm="remove"
        >
          <MTooltip>
            <template #trigger>
              <MButton shape="circle" variant="neutral-lighter" :shadow="false">
                <MIcon name="times" />
              </MButton>
            </template>
            {{ tc('cancel') }}
          </MTooltip>
        </FlotoDeleteBtn>
      </td>
    </template>
  </FlotoCrudContainer>

  <ResultLogModal
    :open="resultLogOpen"
    :title="t('uninstallation_result')"
    :resource-name="resultLogTaskId"
    :text="resultLogText"
    @close="closeResultLog"
  />
</template>
<script setup>
import { reactive, ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useModulesStore } from '@/state/modulesStore'
import { fetchSoftwareUninstallTaskApi, updateUninstallTaskApi } from '@/modules/asset/asset-api'
import { getAssetTypeSystemName } from '@/modules/asset/helpers/asset-type'
import { softwareUninstallationTaskStatusOptions } from '../helpers/option-map'
import constants from '@/constants'
import datetime from '@/filters/datetime'
import AssetTypeIcon from '@/components/custom-icon/asset-type-icon.vue'
import ResourceListTitle from '@/components/resource/resource-list-title.vue'
import ResultLogModal from '@/components/result-log-modal.vue'

defineOptions({ name: 'UninstallationTab' })

const props = defineProps({
  resourceId: { type: Number, required: true },
})

const modulesStore = useModulesStore()

const { t, tc } = useI18n()

const getAssetTypeSystemNameData = getAssetTypeSystemName
const softwareUninstallationTaskStatusOptionsData = softwareUninstallationTaskStatusOptions()

const list = ref(null)
const searchCriterias = reactive({
  quals: [],
})

const tableColumns = [
  {
    name: `${t('task_id')}`,
    key: 'name',
    width: '100px',
    minWidth: '100px',
  },
  {
    name: `${t('asset_id')}`,
    key: 'assetName',
    width: '100px',
    minWidth: '100px',
  },
  {
    name: `${t('asset_type')}`,
    key: 'assetTypeId',
    width: '150px',
    minWidth: '150px',
  },
  {
    name: `${tc('used_by')}`,
    key: 'assignedUserIds',
    width: '100px',
    minWidth: '100px',
  },
  {
    name: `${tc('detection_date')}`,
    key: 'createdTime',
  },
  {
    name: `${t('uninstallation_date')}`,
    key: 'uninstallationDate',
  },
  {
    name: `${t('uninstallation_only_time_by')}`,
    key: 'unistalltationTimeBy',
  },
  {
    name: `${tc('status')}`,
    key: 'status',
    width: '100px',
    minWidth: '100px',
  },
  {
    name: `${tc('result')}`,
    key: 'result',
    width: '220px',
    minWidth: '220px',
  },
  {
    name: `${tc('action', 2)}`,
    key: 'actions',
    width: '100px',
    minWidth: '100px',
  },
]

const resultLogOpen = ref(false)
const resultLogText = ref('')
const resultLogTaskId = ref('')

function openResultLog(item) {
  resultLogText.value = item?.result || ''
  resultLogTaskId.value = item?.name || ''
  resultLogOpen.value = true
}

function closeResultLog() {
  resultLogOpen.value = false
  resultLogTaskId.value = ''
}

const applyCriteria = (searchCriteria, refreshList) => {
  Object.assign(searchCriterias, searchCriteria)
  refreshList()
}

const fetchUninstall = (limit, offset) => {
  return fetchSoftwareUninstallTaskApi(props.resourceId, searchCriterias, limit, offset)
}

const refresh = () => {
  list.value.refresh()
}

const updateUninstall = (item) => {
  return updateUninstallTaskApi({
    id: item.id,
    status: 'cancelled',
  }).then(() => refresh())
}
</script>
