<template>
  <a @click="trigger">
    <slot>
      <MButton id="settings-btn" class="mr-2" variant="default">
        {{ tc('history') }}
      </MButton>
    </slot>
    <FlotoDrawer
      ref="drawerRef"
      width="60%"
      :open="isDrawerOpen"
      @cancel="cancelAction"
      @hide="cancelAction"
    >
      <template v-slot:title> {{ tc('history') }} </template>
      <FlotoCrudContainer
        ref="listRef"
        as-table
        prepend-new-item
        :fetch-fn="getFileServerBuildHistory"
        :columns="tableColumns"
        :per-page="1000"
      >
        <template v-slot:add-controls="{ refreshList }">
          <MCol :size="12">
            <FlotoSearchBar
              ref="searchBarRef"
              :allow-keywords="false"
              :allow-save-search="false"
              :persist-criteria="false"
              prevent-supported-api
              :module-name="constants.FILE_SERVER_BUILD_HISTORY"
              @change="applyCriteria($event, refreshList)"
            />
          </MCol>
        </template>
        <template v-slot:name="{ item }">
          <td class="text-ellipsis">
            {{ item.fileServerName }}
          </td>
        </template>
        <template v-slot:platform="{ item }">
          <td class="text-ellipsis">
            {{ item.platform }}
          </td>
        </template>
        <template v-slot:status="{ item }">
          <td class="text-ellipsis">
            {{ tc(item.status) }}
          </td>
        </template>
        <template v-slot:version="{ item }">
          <td class="text-ellipsis">
            {{ item.version }}
          </td>
        </template>
        <template v-slot:updatedTime="{ item }">
          <td class="text-ellipsis">
            <span v-if="item.updatedTime">{{ datetime(item.updatedTime) }}</span>
            <span v-else>---</span>
          </td>
        </template>
        <template v-slot:remark="{ item }">
          <td class="text-ellipsis">{{ item.remark || '---' }}</td>
        </template>
      </FlotoCrudContainer>
    </FlotoDrawer>
  </a>
</template>
<script setup>
import { ref, reactive } from 'vue'
import { useI18n } from '@/composables/useI18n'
import datetime from '@/filters/datetime'
import Constants from '@/constants'
import { getFileServerBuildHistoryApi } from '../../patch-management-api'
import CloneDeep from 'lodash/cloneDeep'

defineOptions({ name: 'FileServerBuildHistory' })

const { tc } = useI18n()
const constants = Constants

const searchCriterias = reactive({ quals: [] })
const isDrawerOpen = ref(false)
const listRef = ref(null)
const searchTerm = ref('')
const tableColumns = [
  { name: tc('name'), key: 'fileServerName' },
  { name: tc('platform'), key: 'platform' },
  { name: tc('status'), key: 'status' },
  { name: tc('version'), key: 'version' },
  { name: tc('remark', 2), key: 'remark', width: '230px' },
  { name: tc('updated_time'), key: 'updatedTime' },
]

function trigger() {
  setTimeout(() => {
    isDrawerOpen.value = true
  }, 400)
}

function cancelAction() {
  isDrawerOpen.value = false
  // Search bar reopens blank (persist-criteria=false), so drop the stale filter to keep list in sync
  if (searchCriterias.quals?.length) {
    searchCriterias.quals = []
    listRef.value?.refresh()
  }
}

function getFileServerBuildHistory(limit, offset) {
  const criterias = CloneDeep(searchCriterias)
  return getFileServerBuildHistoryApi(criterias, limit, offset)
}

function applyCriteria(searchCriteria, refreshList) {
  Object.assign(searchCriterias, searchCriteria)
  refreshList()
}
</script>
