<template>
  <FlotoCrudContainer
    :key="renderCount"
    ref="ssoConfigListRef"
    as-table
    prepend-new-item
    :default-item="defaultData()"
    :fetch-fn="getSsoConfigs"
    :delete-fn="deleteSsoConfig"
    :create-fn="addSsoConfig"
    :update-fn="updateSsoConfig"
    :use-padding="false"
    scrollable
    :columns="tableColumns"
  >
    <template v-slot:add-controls="{ create, refreshList }">
      <MRow class="mb-4" :gutter="0">
        <MCol :size="6">
          <MInput
            v-model="searchTerm"
            class="search-box"
            :placeholder="tc('search')"
            @change="refreshList"
          >
            <template v-slot:prefix>
              <MIcon name="search" />
            </template>
          </MInput>
        </MCol>
        <MCol :size="6" class="m-align-button">
          <MButton variant="primary" @click="create">
            {{ t('add_identity_provider') }}
          </MButton>
        </MCol>
      </MRow>
    </template>
    <template v-slot:form-header="{ item }">
      {{ t('value_identity_provider', { value: t(item.id ? 'edit' : 'add') }) }}
    </template>
    <template v-slot:form-items="{ item: ssoConfig }">
      <SsoConfigForm
        :form-data="ssoConfig"
        :mapping-key-options="mappingKeyOptions"
        :sso-provider-options="ssoProviderOptions"
      />
    </template>
    <template v-slot:form-actions="{ submit, cancel, item, processing }">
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
    <template v-slot:ssoProvider="{ item }">
      <td class="text-ellipsis">
        {{ (ssoProviderOptions.find((i) => item.ssoProvider === i.key) || {}).text || '---' }}
      </td>
    </template>
    <template v-slot:autoCreateUser="{ item }">
      <td class="text-ellipsis">
        {{ item.autoCreateUser ? tc('yes') : tc('no') }}
      </td>
    </template>
    <template v-slot:ssoEnabled="{ item, update }">
      <td>
        <MSwitch
          :checked="item.ssoEnabled"
          size="small"
          class="mr-2"
          @change="update({ ...item, ssoEnabled: $event })"
        />
      </td>
    </template>
    <template v-slot:actions="{ item, remove, edit }">
      <td class="text-ellipsis">
        <MTooltip>
          <template v-slot:trigger>
            <MIcon name="pencil" class="cursor-pointer text-primary" @click="edit" />
          </template>
          {{ t('edit') }}
        </MTooltip>
        <FlotoDeleteBtn
          only-icon
          class="mx-2"
          :class="{ invisible: !item.canDelete }"
          :message="t('confirm_delete_item', { item: tc('identity_provider') })"
          @confirm="remove"
        />
      </td>
    </template>
  </FlotoCrudContainer>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import SsoConfigForm from './sso-config-form.vue'
import {
  searchSsoConfigApi,
  deleteSsoConfigApi,
  updateSsoConfigApi,
  createSsoConfigApi,
  getSsoConfigMappingSupportedDataApi,
} from '../../api/sso-config-api'

defineOptions({ name: 'SsoConfigList' })

const { t, tc, __t } = useI18n()

const ssoProviderOptions = [
  {
    text: 'Azure AD / Office 365',
    key: 'azure_ad',
    value: 'azure_ad',
  },
  { text: 'Other', key: 'custom', value: 'custom' },
]

const searchTerm = ref('')
const renderCount = ref(1)
const tableColumns = [
  { name: t('name'), key: 'name' },
  { name: tc('identity_provider'), key: 'ssoProvider' },
  { name: __t('auto_create_user'), key: 'autoCreateUser' },
  { name: __t('enabled'), key: 'ssoEnabled' },
  {
    name: tc('action', 2),
    key: 'actions',
    width: '120px',
  },
]
const mappingKeyOptions = ref([])

// created logic
getSsoConfigMappingSupportedData()

function defaultData() {
  const spEntityId = `serviceops-sp-${Math.floor(Math.random() * 10000000000)}`
  return {
    ssoEnabled: true,
    ssoProvider: 'azure_ad',
    spEntityId: spEntityId,
    spAssertionUrl: `${window.location.origin}/api/public/sso/callback`,
    spSingleLogoutUrl: `${window.location.origin}/api/public/sso/logout?spid=${spEntityId}`,
  }
}

function refresh() {
  renderCount.value++
}

function getSsoConfigs(limit, offset) {
  return searchSsoConfigApi({ name: searchTerm.value }, limit, offset)
}

function deleteSsoConfig({ id }) {
  return deleteSsoConfigApi(id).then((data) => {
    refresh()
    return data
  })
}

function updateSsoConfig(data) {
  return updateSsoConfigApi(data).then((d) => {
    refresh()
    return d
  })
}

function addSsoConfig(data) {
  const requestData = { ...data }
  return createSsoConfigApi(requestData).then((data) => {
    refresh()
    return data
  })
}

function getSsoConfigMappingSupportedData() {
  return getSsoConfigMappingSupportedDataApi().then((data) => {
    mappingKeyOptions.value = data.map((d) => ({
      text: d.displayName,
      key: d.key,
    }))
  })
}
</script>
