<template>
  <AdminPage remove-scroll>
    <FlotoCrudContainer
      ref="listRef"
      as-table
      prepend-new-item
      :default-item="defaultItem"
      :fetch-fn="getCredentials"
      :delete-fn="deleteCredentials"
      :create-fn="createCredentials"
      :update-fn="updateCredentials"
      :columns="tableColumns"
      @form-hide="testProcessing = false"
    >
      <template v-slot:add-controls="{ create }">
        <MRow class="mb-4 px-4" :gutter="0">
          <MCol :size="12" class="!flex justify-end">
            <FlotoLink
              class="mx-2"
              variant="default"
              as-button
              :to="
                getModuleRoute('import-csv-batch', '', {
                  params: {
                    moduleName: Constants.CREDENTIAL,
                  },
                  query: {
                    discoveryType: 'wmi',
                  },
                })
              "
            >
              {{ t('import_credentials') }}
            </FlotoLink>
            <MButton variant="primary" @click="create">
              {{ t('create_credentials') }}
            </MButton>
          </MCol>
        </MRow>
      </template>
      <template v-slot:form-header="{ item }">
        <div class="flex flex-col">
          <span>{{ t('value_credentials', { value: t(item.id ? 'edit' : 'create') }) }}</span>
          <span class="text-sm font-normal text-neutral-light mt-1">
            {{ t('learn_how_to_configure_credentials') }}
            <a
              id="credential-docs-link"
              :href="CREDENTIALS_DOCS_URL"
              target="_blank"
              rel="noopener noreferrer"
              class="text-primary"
            >
              {{ t('credential_configuration_guide') }}
              <span class="ml-1"><MIcon name="external-link" size="20px" /></span>
            </a>
          </span>
        </div>
      </template>
      <template v-slot:form-items="{ item: credentials, resetForm }">
        <CredentialsForm
          :form-data="credentials"
          :reset-form="resetForm"
          :oauth-url="oauthUrl"
          :scope="scope"
        />
      </template>
      <template
        v-slot:form-actions="{
          submit,
          cancel,
          item,
          processing,
          validate,
          validateSilently,
          resetForm,
        }"
      >
        <TestConnectionBtn
          v-if="!isSaasApplication && TEST_CONNECTION_TYPES.includes(item.discoveryType)"
          :validate="validate"
          :validate-silently="validateSilently"
          :test-connection="testConnection"
          :item="item"
          :credential-type="item.discoveryType"
          :processing="testProcessing"
        />
        <MButton
          id="update-save-btn"
          :loading="submitProcessing"
          @click="handleSubmit(item, submit, resetForm, processing, validate)"
        >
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
      <template v-slot:discoveryType="{ item, edit }">
        <td class="resource-link">
          <FlotoAnchorLink @click="edit">
            {{ __t(item.discoveryType) }}
          </FlotoAnchorLink>
        </td>
      </template>
      <template v-slot:description="{ item, edit }">
        <td class="resource-link">
          <FlotoAnchorLink @click="edit">
            {{ item.description }}
          </FlotoAnchorLink>
        </td>
      </template>
      <template v-slot:actions="{ item, remove, edit }">
        <td class="text-ellipsis">
          <div class="flex flex-1">
            <MTooltip>
              <template v-slot:trigger>
                <MButton
                  variant="transparent"
                  :shadow="false"
                  class="small-icon-button"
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
              :class="{ invisible: !item.canDelete }"
              :message="t('confirm_delete_item', { item: __t('credential') })"
              @confirm="remove"
            />
          </div>
        </td>
      </template>
    </FlotoCrudContainer>
  </AdminPage>
</template>

<script setup>
import { ref, computed, getCurrentInstance } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useModules } from '@/composables/useModules'
import { useNotifications } from '@/composables/useNotifications'
import { usePreferenceComputed } from '@/state/preference/helpers'
import { useLicenseComputed } from '@/state/license/helpers'
import Constants from '@constants'
import CredentialsForm from '../components/discovery-component/credentials-form.vue'
import TestConnectionBtn from '../components/discovery-component/test-connection-btn.vue'
import {
  getCredentialsApi,
  deleteCredentialsApi,
  createCredentialsApi,
  updateCredentialsApi,
  testCredentialsApi,
} from '../api/credentials-api'
import { TEST_CONNECTION_TYPES, CREDENTIALS_DOCS_URL } from '../helpers/credentials-config'

defineOptions({ name: 'CredentialsList' })

const { t, tc, __t } = useI18n()
const { getModuleRoute } = useModules()
const { errorNotification, successNotification } = useNotifications()
const { tenantPrefrences } = usePreferenceComputed()
const { isSaasApplication } = useLicenseComputed()
const app = getCurrentInstance()

const scope = 'https://www.googleapis.com/auth/admin.directory.device.chromeos.readonly'
const defaultItem = {
  discoveryType: 'wmi',
  securityLevel: 'private_authentication',
}

const listRef = ref(null)
const searchTerm = ref('')
const testProcessing = ref(false)
const submitProcessing = ref(false)

const tableColumns = [
  { name: t('name'), key: 'name' },
  {
    name: __t('credential_type'),
    key: 'discoveryType',
  },
  {
    name: t('description'),
    key: 'description',
  },
  {
    name: tc('action', 2),
    key: 'actions',
    width: '120px',
  },
]

const oauthUrl = computed(() => {
  return `${tenantPrefrences.value.baseUrl.value}/oauth/callback`
})

function getCredentials(limit, offset) {
  return getCredentialsApi({}, limit, offset)
}

function deleteCredentials({ id }) {
  return deleteCredentialsApi(id)
}

function createCredentials(data) {
  submitProcessing.value = true
  const requestData = { ...data, enabled: true }
  return createCredentialsApi(requestData)
    .then((data) => {
      return data
    })
    .finally(() => {
      submitProcessing.value = false
      localStorage.removeItem('app:oauth.code')
    })
}

function updateCredentials(data) {
  submitProcessing.value = true
  return updateCredentialsApi(data)
    .then((data) => {
      return data
    })
    .finally(() => {
      submitProcessing.value = false
      localStorage.removeItem('app:oauth.code')
    })
}

function testConnection(data) {
  testProcessing.value = true
  testFn({
    credentialRest: data.item,
    ipAddress: data.ipAddress,
    pollerId: data.pollerId,
  }).finally(() => (testProcessing.value = false))
}

async function handleSubmit(item, submitFn, resetFormFn, processing, validate) {
  if (item.discoveryType === 'oauth') {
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
    submitFn()
  }
}

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

async function getCode() {
  const oauthCode = localStorage.getItem('app:oauth.code')
  if (!oauthCode) {
    await wait(2000)
    return getCode()
  }
  return oauthCode
}

function testFn(data) {
  return testCredentialsApi(data).then((response) => {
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
</script>
