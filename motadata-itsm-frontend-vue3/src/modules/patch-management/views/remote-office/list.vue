<template>
  <div class="flex flex-col h-full">
    <div class="flex-1 min-h-0 flex flex-col">
      <FlotoCrudContainer
        ref="listRef"
        as-table
        prepend-new-item
        :default-item="defaultItem"
        :fetch-fn="getRemoteOffices"
        :create-fn="createRemoteOffice"
        :update-fn="updateRemoteOffices"
        :delete-fn="deleteRemoteOffice"
        :columns="tableColumns"
        form-width="65%"
      >
        <template v-slot:add-controls="{ create }">
          <MRow class="mb-4" :gutter="0"
            ><MCol :size="12" class="m-align-button"
              ><MButton id="create-remote-office-btn" variant="primary" @click="create">{{
                t('create_remote_office')
              }}</MButton></MCol
            ></MRow
          >
        </template>
        <template v-slot:form-header="{ item }">{{
          t('value_remote_office', { value: t(item.id ? 'edit' : 'create') })
        }}</template>
        <template v-slot:form-items="{ item: remoteoffice, resetForm }"
          ><RemoteOfficeForm :form-data="remoteoffice" :reset-form="resetForm"
        /></template>
        <template v-slot:form-actions="{ submit, cancel, item, processing }">
          <MButton id="create-update-btn" :loading="processing" @click="submit">{{
            t(item.id ? 'update' : 'create')
          }}</MButton>
          <MButton id="cancel-btn" variant="default" @click="cancel">{{ t('cancel') }}</MButton>
        </template>
        <template v-slot:name="{ item, edit }"
          ><td class="resource-link">
            <FlotoAnchorLink @click="edit">{{ item.name || '---' }}</FlotoAnchorLink>
          </td></template
        >
        <template v-slot:port="{ item }"
          ><td class="text-ellipsis">{{ item.port || '---' }}</td></template
        >
        <template v-slot:computerIds="{ item }">
          <td class="resource-link">
            <FlotoDrawer
              :open="currentSelectedItemId === item.id"
              class="flex"
              @hide="currentSelectedItemId = null"
            >
              <template v-slot:title>{{ tc('managed_endpoint') }}</template>
              <template v-slot:trigger>
                <a
                  :disabled="(item.computerIds || []).length === 0"
                  class="text-neutral"
                  @click="currentSelectedItemId = item.id"
                  >{{ (item.computerIds || []).length }}</a
                >
              </template>
              <ComputerList
                :ids="item.computerIds"
                searchable
                show-agent-id
                show-last-sync-date
                show-endpoint-group
                :fetch-fn="fetchComputers"
              />
              <template v-slot:actions="{ hide }"
                ><MButton variant="default" @click="hide">{{ t('cancel') }}</MButton></template
              >
            </FlotoDrawer>
          </td>
        </template>
        <template v-slot:fileServerId="{ item }"
          ><td class="text-ellipsis">{{ getFileServerName(item.fileServerId) }}</td></template
        >
        <template v-slot:proxyConfigId="{ item }">
          <td class="text-ellipsis">
            <ProxyServerPicker
              v-if="item.proxyConfigId"
              :model-value="item.proxyConfigId"
              :types="['configure_manually', 'dmz']"
              disabled
              text-only
            /><span v-else>---</span>
          </td>
        </template>
        <template v-slot:actions="{ item, remove, edit }">
          <td class="text-ellipsis">
            <div class="flex flex-1">
              <MTooltip :class="{ invisible: !item.updatebleOob }">
                <template v-slot:trigger
                  ><MButton
                    variant="transparent"
                    :shadow="false"
                    class="small-icon-button"
                    @click="edit"
                    ><MIcon name="pencil" size="lg" /></MButton
                ></template>
                {{ t('edit') }}
              </MTooltip>
              <FlotoDeleteBtn
                only-icon
                size="lg"
                :class="{ invisible: !item.deleteableOob }"
                :message="t('confirm_delete_item', { item: tc('remote_office') })"
                @confirm="remove"
              />
            </div>
          </td>
        </template>
      </FlotoCrudContainer>
    </div>
  </div>
</template>
<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useNotifications } from '@/composables/useNotifications'
import ComputerList from '@components/item-selection-list/computer-list.vue'
import { getDiscoveryAgentsApi } from '@modules/asset-management/api/discovery-agents-api'
import CloneDeep from 'lodash/cloneDeep'
import { buildRelationalQualificationStructure } from '@data/qualification'
import RemoteOfficeForm from './remote-office-form.vue'
import ProxyServerPicker from '@components/data-picker/proxy-server-picker.vue'
import {
  getRemoteOfficesApi,
  updateRemoteOfficesApi,
  createRemoteOfficeApi,
  deleteRemoteOfficeApi,
} from './../../api/remote-office-api'
import { getFileServerListApi } from '@modules/patch-management/patch-management-api'

defineOptions({ name: 'RemoteOffice' })

const { t, tc, __tc } = useI18n()
const { errorNotification } = useNotifications()

const defaultItem = { computerIds: [] }
const listRef = ref(null)
const currentSelectedItemId = ref(null)
const fileServerList = ref([])

const tableColumns = [
  { name: t('name'), key: 'name' },
  { name: tc('managed_endpoint'), key: 'computerIds' },
  { name: t('proxy_server'), key: 'proxyConfigId' },
  { name: tc('file_server'), key: 'fileServerId' },
  { name: tc('action'), key: 'actions', width: '120px' },
]

function fetchComputers(filters, searchCriterias, limit, offset) {
  const criterias = CloneDeep(searchCriterias)
  criterias.quals.push(buildRelationalQualificationStructure('id', 'in', filters.ids, 'long', 'db'))
  return getDiscoveryAgentsApi(criterias, {}, limit, offset)
}

function getRemoteOffices(limit, offset) {
  return getRemoteOfficesApi({}, limit, offset)
}
function updateRemoteOffices(data) {
  return updateRemoteOfficesApi(data).then(() => refresh())
}
function refresh() {
  listRef.value.refresh()
}

function createRemoteOffice(data) {
  if (!data.computerIds.length) {
    errorNotification({ message: __tc('managed_endpoint_field_is_required') })
    return Promise.reject(new Error())
  }
  return createRemoteOfficeApi(data).then(() => refresh())
}

function deleteRemoteOffice({ id }) {
  return deleteRemoteOfficeApi(id).then(() => refresh())
}

function getFileServerList() {
  return getFileServerListApi().then((data) => {
    fileServerList.value = data.items
  })
}
function getFileServerName(id) {
  const data = fileServerList.value.find((i) => i.id === id)
  return (data || {}).name ? (data || {}).name : '---'
}

// created
getFileServerList()
</script>
