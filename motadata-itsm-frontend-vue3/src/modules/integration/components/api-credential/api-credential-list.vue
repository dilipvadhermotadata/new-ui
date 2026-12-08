<template>
  <FlotoCrudContainer
    as-table
    prepend-new-item
    :fetch-fn="getApiCredentials"
    :delete-fn="deleteApiCredential"
    :create-fn="addApiCredential"
    :update-fn="updateApiCredential"
    :columns="tableColumns"
    :default-item="{ apiAuthType: 'basic_auth', apiKeyValueMap: {} }"
    :use-padding="false"
    @form-hide="formDrawerHide"
  >
    <template v-slot:add-controls="{ create, refreshList }">
      <MRow class="mb-4 mx-2" :gutter="0">
        <MCol :size="6">
          <MInput
            v-model="searchTerm"
            class="search-box"
            :placeholder="tc('search')"
            @update:model-value="refreshList"
          >
            <template v-slot:prefix>
              <MIcon name="search" />
            </template>
          </MInput>
        </MCol>
        <MCol :size="6" class="m-align-button">
          <MButton variant="primary" @click="create">
            {{ t('add_module', { module: tc('api_credential') }) }}
          </MButton>
        </MCol>
      </MRow>
    </template>
    <template v-slot:form-header="{ item }">
      {{
        item.id
          ? t('edit_module', { module: tc('api_credential') })
          : t('add_module', { module: tc('api_credential') })
      }}
    </template>
    <template v-slot:form-items="{ item: credential, resetForm }">
      <ApiCredentialForm :form-data="credential" :reset-form="resetForm" :oauth-url="oauthUrl" />
    </template>
    <template v-slot:form-actions="{ submit, cancel, item, processing, resetForm, validate }">
      <MButton
        id="update-add-btn"
        class="mx-1"
        :loading="submitProcessing"
        @click="() => handleSubmit(item, submit, resetForm, processing, validate)"
      >
        {{ t(item.id ? 'update' : 'add') }}
      </MButton>
      <MButton id="cancel-btn" variant="default" @click="cancel">
        {{ t('cancel') }}
      </MButton>
    </template>
    <template v-slot:name="{ item, edit }">
      <td class="resource-link">
        <FlotoAnchorLink :aria-label="item.name" @click="edit">
          {{ item.name }}
        </FlotoAnchorLink>
      </td>
    </template>
    <template v-slot:apiAuthType="{ item }">
      <td class="text-ellipsis">
        {{ (apiAuthTypeOptionsList.find((o) => o.key === item.apiAuthType) || {}).text || '---' }}
      </td>
    </template>
    <template v-slot:description="{ item }">
      <td class="text-ellipsis">
        {{ item.description || '---' }}
      </td>
    </template>
    <template v-slot:proxyConfigId="{ item }">
      <td class="text-ellipsis">
        <ProxyServerPicker
          v-if="item.proxyConfigId"
          :model-value="item.proxyConfigId"
          disabled
          text-only
        /><span v-else>---</span>
      </td>
    </template>
    <template v-slot:actions="{ item, remove, edit }">
      <td class="text-ellipsis">
        <span class="flex items-center">
          <MTooltip>
            <template v-slot:trigger>
              <MButton variant="transparent" class="small-icon-button cursor-pointer" @click="edit">
                <MIcon name="pencil" size="lg" />
              </MButton>
            </template>
            {{ t('edit') }}
          </MTooltip>

          <FlotoDeleteBtn
            only-icon
            size="lg"
            :class="{ invisible: !item.canDelete }"
            :message="t('confirm_delete_item', { item: tc('credential') })"
            @confirm="remove"
          />
        </span>
      </td>
    </template>
  </FlotoCrudContainer>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { usePreferenceComputed } from '@/state/preference/helpers'
import ApiCredentialForm from './api-credential-form.vue'
import {
  getApiCredentialsApi,
  deleteApiCredentialApi,
  updateApiCredentialApi,
  createApiCredentialApi,
} from '../../api-credential-api'
import { apiAuthTypeOptions } from './option-map'
import ProxyServerPicker from '@components/data-picker/proxy-server-picker.vue'

defineOptions({ name: 'ApiCredentialList' })

const { t, tc } = useI18n()
const { tenantPrefrences } = usePreferenceComputed()

const apiAuthTypeOptionsList = apiAuthTypeOptions()
const submitProcessing = ref(false)
const searchTerm = ref('')

const tableColumns = [
  { name: t('name'), key: 'name' },
  {
    name: tc('credential_type'),
    key: 'apiAuthType',
  },
  {
    name: t('description'),
    key: 'description',
  },
  {
    name: tc('proxy_server'),
    key: 'proxyConfigId',
  },
  {
    name: tc('action', 2),
    key: 'actions',
    width: '120px',
  },
]

const oauthUrl = computed(() => {
  return `${tenantPrefrences.value?.baseUrl?.value}/oauth/callback`
})

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function getApiCredentials(limit, offset) {
  return getApiCredentialsApi({ name: searchTerm.value }, limit, offset)
}

function deleteApiCredential({ id }) {
  return deleteApiCredentialApi(id)
}

function updateApiCredential(data) {
  return updateApiCredentialApi(data)
    .then((data) => {
      return data
    })
    .finally(() => {
      localStorage.removeItem('app:oauth.code')
      submitProcessing.value = false
    })
}

function addApiCredential(data) {
  const requestData = { ...data, enabled: true }
  return createApiCredentialApi(requestData)
    .then((data) => {
      return data
    })
    .finally(() => {
      localStorage.removeItem('app:oauth.code')
      submitProcessing.value = false
    })
}

async function getCode() {
  const oauthCode = localStorage.getItem('app:oauth.code')
  if (!oauthCode) {
    await wait(2000)
    return getCode()
  }
  return oauthCode
}

async function handleSubmit(item, submitFn, resetFormFn, processing, validate) {
  if (item.apiAuthType === 'oauth') {
    validate().then(() => {
      localStorage.removeItem('app:oauth.code')
      submitProcessing.value = true
      let updatedData = item
      const urlScope = encodeURIComponent(updatedData.scope)
      const oauthUrlWindow = window.open(
        `${updatedData.authUrl}?client_id=${updatedData.clientId}&redirect_uri=${oauthUrl.value}&scope=${urlScope}&response_type=code&access_type=offline&prompt=consent`,
        '_blank'
      )
      getCode()
        .then((oauthCode) => {
          updatedData = {
            ...updatedData,
            code: oauthCode,
          }
          resetFormFn(updatedData)
          if (oauthCode && typeof oauthCode === 'string') {
            oauthUrlWindow.close()
          }
          submitFn()
        })
        .finally(() => {
          submitProcessing.value = false
        })
    })
  } else {
    submitProcessing.value = processing
    submitFn()
  }
}

function formDrawerHide() {
  submitProcessing.value = false
}
</script>
