<template>
  <div class="flex flex-1 flex-col min-h-0">
    <FlotoCrudContainer
      as-table
      prepend-new-item
      selectable
      :fetch-fn="getFileServer"
      :update-fn="updateFileServer"
      :delete-fn="deleteFileServer"
      :columns="tableColumns"
      @form-hide="testProcessing = false"
      @selection-change="emit('selection-change', $event)"
      @pageChange="bulkUpdateErrors = null"
    >
      <template v-slot:add-controls="{ refreshList }">
        <MRow :gutter="0" class="mb-2 !flex !items-stretch">
          <MCol :size="6" class="!flex items-stretch">
            <div v-if="props.searchable" class="flex-1 mr-1">
              <FlotoSearchBar
                ref="searchBarRef"
                :allow-keywords="false"
                :allow-save-search="false"
                :persist-criteria="false"
                :module-name="constants.FILE_SERVER"
                :credential-profile-type="constants.FILE_SERVER"
                @change="applyCriteria($event, refreshList)"
              />
            </div>
            <MTooltip v-if="props.allowBulkAction">
              <template v-slot:trigger>
                <MButton
                  id="refresh-btn"
                  shape="circle"
                  variant="neutral-lighter"
                  :shadow="false"
                  class="mx-1"
                  :aria-label="t('refresh')"
                  @click="refreshList"
                >
                  <MIcon name="sync" />
                </MButton>
              </template>
              {{ tc('refresh') }}
            </MTooltip>
          </MCol>
        </MRow>
      </template>
      <template v-slot:form-header="{ item }">
        {{ t('edit_server_list') }}
      </template>
      <template v-slot:form-items="{ item: fileServer, resetForm }">
        <FileServerForm :form-data="fileServer" :reset-form="resetForm" />
      </template>
      <template v-slot:form-actions="{ submit, cancel, item, processing }">
        <MButton id="update-save-btn" :loading="processing" @click="submit">
          {{ t('update') }}
        </MButton>
        <MButton id="cancel-btn" variant="default" @click="cancel">
          {{ t('cancel') }}
        </MButton>
      </template>
      <template v-if="props.allowBulkAction" v-slot:bulk-actions="slotData">
        <FileServerBulkActions v-bind="slotData" @bulk-update-error="handleBulkUpdateErrors" />
      </template>
      <template v-slot:name="{ item }">
        <td class="text-ellipsis">
          <FlotoDot
            :bg="item.active ? '#6bda7b' : '#ffe000'"
            class="cursor-pointer mr-2"
            :size="12"
          />
          {{ item.name }}
        </td>
      </template>
      <template v-slot:hostName="{ item }">
        <td class="text-ellipsis">
          <span v-if="item.hostName">{{ item.hostName }}</span>
          <span v-else>---</span>
        </td>
      </template>
      <template v-slot:serverUrl="{ item }">
        <td class="text-ellipsis">
          <span v-if="item.serverUrl">{{ item.serverUrl }}</span>
          <span v-else>---</span>
        </td>
      </template>
      <template v-slot:ipAddress="{ item }">
        <td class="text-ellipsis">
          <span v-if="item.ipAddress">{{ item.ipAddress }}</span>
          <span v-else>---</span>
        </td>
      </template>
      <template v-slot:version="{ item }">
        <td class="text-ellipsis">
          <span v-if="item.version">{{ item.version }}</span>
          <span v-else>---</span>
        </td>
      </template>
      <template v-slot:primaryServer="{ item }">
        <td class="text-ellipsis">
          {{ item.primaryServer ? t('yes') : t('no') }}
        </td>
      </template>
      <template v-slot:osName="{ item }">
        <td class="text-ellipsis">
          <span v-if="item.osName">{{ item.osName }}</span>
          <span v-else>---</span>
        </td>
      </template>
      <template v-slot:lastRefreshCallTime="{ item }">
        <td class="text-ellipsis">
          <span v-if="item.lastRefreshCallTime">{{
            formatDateTime(item.lastRefreshCallTime)
          }}</span>
          <span v-else>---</span>
        </td>
      </template>
      <template v-slot:credentialProfileName="{ item }">
        <td class="text-ellipsis">
          <div class="flex">{{ item.credentialProfileName || '---' }}</div>
        </td>
      </template>
      <template v-slot:actions="{ item, edit, remove }">
        <td class="text-ellipsis">
          <span class="flex items-center">
            <MTooltip>
              <template v-slot:trigger>
                <MButton
                  variant="transparent"
                  class="small-icon-button cursor-pointer"
                  @click="openTestModal(item)"
                >
                  <MIcon name="test-connection" size="lg" />
                </MButton>
              </template>
              {{ t('test_connection') }}
            </MTooltip>
            <MTooltip>
              <template v-slot:trigger>
                <MButton
                  variant="transparent"
                  class="small-icon-button cursor-pointer"
                  @click="edit"
                >
                  <MIcon name="pencil" size="lg" />
                </MButton>
              </template>
              {{ t('edit') }}
            </MTooltip>
            <FlotoDeleteBtn
              only-icon
              size="lg"
              :message="t('confirm_delete_item', { item: tc('server_list') })"
              @confirm="remove"
            />
          </span>
        </td>
      </template>
    </FlotoCrudContainer>
    <FlotoConfirmModal
      :open="showTestModal"
      :processing="testProcessing"
      @cancel="handleTestCancel"
      @confirm="testConnection(testItem)"
    >
      <template v-slot:icon>
        <MIcon name="test-connection" class="w-full text-primary" size="2x" />
      </template>
      <template v-slot:message>
        {{ t('confirm_test_connection') }}
      </template>
    </FlotoConfirmModal>
  </div>
</template>

<script setup>
import { ref, reactive, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Constants from '@/constants'
import { useNotifications } from '@/composables/useNotifications'
import {
  getFileServerApi,
  updateFileServerApi,
  deleteFileServerApi,
  testFileServerApi,
} from '../../patch-management-api'
import FileServerForm from './file-server-form.vue'
import CloneDeep from 'lodash/cloneDeep'
import FileServerBulkActions from './file-server-bulk-actions.vue'
import datetimeFilter from '@/filters/datetime.js'

defineOptions({ name: 'FileServerList' })

const props = defineProps({
  searchable: { type: Boolean, default: false },
  allowBulkAction: { type: Boolean, default: false },
})

const emit = defineEmits(['selection-change'])
const { t, tc } = useI18n()
const formatDateTime = (value) => datetimeFilter(value)
const constants = Constants
const { successNotification, errorNotification } = useNotifications()

const searchCriterias = reactive({ quals: [] })
const testProcessing = ref(false)
const testItem = ref(null)
const showTestModal = ref(false)
const bulkUpdateErrors = ref(null)
const searchBarRef = ref(null)

const tableColumns = computed(() => {
  const columns = [
    { name: t('name'), key: 'name' },
    { name: t('host_name'), key: 'hostName' },
    { name: t('ip_address'), key: 'ipAddress' },
    { name: t('server_url'), key: 'serverUrl' },
    { name: tc('os'), key: 'osName' },
    { name: t('last_sync_date'), key: 'lastRefreshCallTime' },
    { name: t('credential_profile'), key: 'credentialProfileName' },
    { name: t('version'), key: 'version' },
    { name: t('primary_server'), key: 'primaryServer' },
    { name: tc('action', 2), key: 'actions', width: '120px' },
  ]
  return columns
})

function applyCriteria(searchCriteria, refreshList) {
  Object.assign(searchCriterias, searchCriteria)
  refreshList()
}

function handleBulkUpdateErrors(errors) {
  bulkUpdateErrors.value = errors
}

function testFn(data) {
  return testFileServerApi(data).then((response) => {
    if (response === false) {
      errorNotification({ message: t('file_server_connection_fail') })
    } else if (response === true) {
      successNotification({ message: t('file_server_connection_success') })
    }
  })
}

function openTestModal(item) {
  testItem.value = item
  showTestModal.value = true
}

function handleTestCancel() {
  showTestModal.value = false
  testItem.value = null
}

function testConnection(data) {
  testProcessing.value = true
  testFn(data).finally(() => {
    testProcessing.value = false
    showTestModal.value = false
    testItem.value = null
  })
}

function getFileServer(limit, offset) {
  const criterias = CloneDeep(searchCriterias)
  return getFileServerApi(criterias, {}, limit, offset)
}

function updateFileServer(data) {
  return updateFileServerApi(data)
}

function deleteFileServer({ id }) {
  const ids = [id]
  return deleteFileServerApi(ids, true)
}
</script>
