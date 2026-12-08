<template>
  <AdminPage remove-scroll>
    <FlotoCrudContainer
      as-table
      prepend-new-item
      :columns="tableColumns"
      :fetch-fn="getProxyData"
      :create-fn="addProxyServer"
      :update-fn="updateProxyType"
      :delete-fn="deleteProxyServer"
      class="h-full px-4"
    >
      <template v-slot:add-controls="{ create, refreshList }">
        <MRow class="mb-4" :gutter="0">
          <MCol :size="6">
            <MInput
              v-model="searchTerm"
              class="search-box"
              :placeholder="tc('search')"
              @enterKey="refreshList"
            >
              <template v-slot:prefix>
                <MIcon name="search" />
              </template>
            </MInput>
          </MCol>
          <MCol :size="6" class="m-align-button">
            <MButton variant="primary" @click="create">
              {{ t('add_proxy_server') }}
            </MButton>
          </MCol>
        </MRow>
      </template>
      <template v-slot:form-header="{ item }">
        {{ t('value_proxy_server', { value: t(item.id ? 'edit' : 'add') }) }}
      </template>
      <template v-slot:form-items="{ item: proxyData }">
        <ProxyServerConfiguration :form-data="proxyData" />
      </template>
      <template v-slot:form-actions="{ submit, cancel, item, processing, validate }">
        <ProxyTestConnectionBtn :item="item" :validate="validate" class="mr-2" />
        <MButton id="update-add-btn" :loading="processing" @click="submit">
          {{ t(item.id ? 'update' : 'add') }}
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
      <template v-slot:type="{ item }">
        <td class="text-ellipsis">
          {{ __t(item.proxyType) }}
        </td>
      </template>
      <template v-slot:host="{ item }">
        <td class="text-ellipsis">
          {{ item.proxyHost }}
        </td>
      </template>
      <template v-slot:port="{ item }">
        <td class="text-ellipsis">
          {{ item.proxyPort }}
        </td>
      </template>
      <template v-slot:enabled="{ item, update }">
        <td align="center">
          <MSwitch
            :checked="item.enabled"
            size="small"
            @change="($event) => toggleProxyServer({ ...item, enabled: $event }, update)"
          />
        </td>
      </template>
      <template v-slot:actions="{ remove, edit }">
        <td class="text-ellipsis">
          <div class="flex items-center">
            <MTooltip>
              <template v-slot:trigger>
                <MButton variant="transparent" class="small-icon-button" @click="edit">
                  <MIcon name="pencil" />
                </MButton>
              </template>
              {{ t('edit') }}
            </MTooltip>

            <FlotoDeleteBtn
              only-icon
              size="lg"
              :message="
                t('confirm_delete_item', {
                  item: t('proxy_server'),
                })
              "
              @confirm="remove"
            />
          </div>
        </td>
      </template>
    </FlotoCrudContainer>
  </AdminPage>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import ProxyServerConfiguration from '../components/proxy-server-config-form.vue'
import ProxyTestConnectionBtn from '../components/proxy-test-connection-btn.vue'
import {
  getProxyServerConfigApi,
  saveProxyServerConfigApi,
  createProxyServerConfigApi,
  deleteProxyServerApi,
} from '@modules/patch-management/patch-management-api'

defineOptions({ name: 'ProxyServerConfigView' })

const { t, tc, __t } = useI18n()

const searchTerm = ref('')
const tableColumns = [
  { name: t('name'), key: 'name' },
  { name: tc('type'), key: 'type' },
  { name: tc('host'), key: 'host' },
  { name: tc('port'), key: 'port' },
  { name: tc('enabled'), key: 'enabled', width: '80px' },
  { name: tc('action', 2), key: 'actions', width: '120px' },
]

function getProxyData(limit, offset) {
  return getProxyServerConfigApi({ name: searchTerm.value }, limit, offset)
}

function addProxyServer(data) {
  const requestData = { ...data, enabled: true }
  return createProxyServerConfigApi(requestData)
}

function deleteProxyServer({ id }) {
  return deleteProxyServerApi(id)
}

function updateProxyType(data) {
  return saveProxyServerConfigApi(data)
}

function toggleProxyServer(item, updateFn) {
  updateFn(item)
}
</script>
