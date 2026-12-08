<template>
  <FlotoCrudContainer
    ref="ssoUserImportListRef"
    as-table
    prepend-new-item
    :fetch-fn="getSsoUserImports"
    :delete-fn="deleteSsoUserImport"
    :create-fn="addSsoUserImport"
    :update-fn="updateSsoUserImport"
    :columns="tableColumns"
    scrollable
    :use-padding="false"
    :default-item="{ blockUnFoundUser: true }"
    @form-hide="isSchedulerEditing = false"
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
            {{ t('add_user_import') }}
          </MButton>
        </MCol>
      </MRow>
    </template>
    <template v-slot:form-header="{ item }">
      {{
        t(item.id ? 'edit_label' : 'add_label', {
          label: isSchedulerEditing ? tc('scheduler') : tc('user_import'),
        })
      }}
    </template>
    <template v-slot:form-items="{ item: userImport, resetForm }">
      <UserImportScheduleForm
        v-if="isSchedulerEditing"
        :form-data="userImport"
        :reset-form="resetForm"
      />
      <UserImportConfigForm
        v-else
        ref="userImportConfigFormRef"
        :form-data="userImport"
        :reset-form="resetForm"
        @update-default-data="updateDefaultData"
      />
    </template>
    <template v-slot:form-actions="{ submit, cancel, item, validate }">
      <MButton
        v-if="
          !isSchedulerEditing &&
          (item.ssoProvider !== 'google_workspace' || (item.id && canTestConnection(item)))
        "
        id="test-connection-btn"
        variant="primary"
        :loading="testProcessing"
        @click="() => validate().then((response) => response && testConnection(item))"
      >
        {{ tc('test_connection') }}
      </MButton>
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
        {{ (ssoProviderOptions.find((o) => o.key === item.ssoProvider) || {}).text || '---' }}
      </td>
    </template>
    <template v-slot:ssoConfigId="{ item }">
      <td class="text-ellipsis">
        <SsoConfigPicker
          v-if="item.ssoConfigId"
          :model-value="item.ssoConfigId"
          disabled
          text-only
        /><span v-else>---</span>
      </td>
    </template>
    <template v-slot:frequency="{ item }">
      <td class="text-ellipsis">
        {{ tc(item.frequency === 'interval' ? 'hourly' : item.frequency || __t('not_scheduled')) }}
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
    <template v-slot:executionStatus="{ item }">
      <td class="text-ellipsis">
        {{ item.executionStatus || '---' }}
      </td>
    </template>
    <template v-slot:enabled="{ item, update }">
      <td>
        <MSwitch
          :checked="item.enabled"
          size="small"
          class="mr-2"
          @change="toggleSsoUserImport(item.id, !$event)"
        />
      </td>
    </template>
    <template v-slot:actions="{ item, remove, edit }">
      <td class="text-ellipsis">
        <div class="flex justify-left items-center">
          <UserImportHistoryDrawer :resource-id="item.id" />
          <ImportLdapUser
            v-if="item.enabled"
            class="mr-1"
            @done="handleImportUser(item.ssoProvider, item.id)"
          />
          <MTooltip>
            <template v-slot:trigger>
              <MButton
                variant="transparent"
                class="small-icon-button cursor-pointer"
                @click="handleEditScheduler(edit)"
              >
                <MIcon name="calendar" size="lg" />
              </MButton>
            </template>
            {{ t('scheduler') }}
          </MTooltip>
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
            :message="t('confirm_delete_item', { item: tc('user_import') })"
            @confirm="remove"
          />
        </div>
      </td>
    </template>
  </FlotoCrudContainer>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import SsoConfigPicker from '@/components/data-picker/sso-config-picker.vue'
import { ssoProviderOption } from '@/modules/it-infrastructure/helpers/option-map.js'
import {
  searchSsoUserImportConfigurationsApi,
  deleteSsoUserImportConfigurationsApi,
  updateSsoUserImportConfigurationsApi,
  createSsoUserImportConfigurationsApi,
  getImportUserApi,
  testSsoUserImportConfigurationApi,
  toggleSsoUserImportConfigurationsApi,
} from '../../api/user-import-api'
import UserImportConfigForm from '../../components/user-import-config/user-import-config-form.vue'
import UserImportScheduleForm from '../../components/user-import-config/user-import-schedule-tab.vue'
import ImportLdapUser from '../../components/import-ldap-user-btn.vue'
import UserImportHistoryDrawer from '../../components/user-import-config/user-import-history-drawer.vue'
import ProxyServerPicker from '@/components/data-picker/proxy-server-picker.vue'
import IsEqual from 'lodash/isEqual'

defineOptions({ name: 'SsoUserImportList' })

const { t, tc, __t } = useI18n()

const GOOGLE_WORKSPACE = 'google_workspace'
const GOOGLE_AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth'
const GOOGLE_SCOPE =
  'https://www.googleapis.com/auth/admin.directory.group.readonly https://www.googleapis.com/auth/admin.directory.user.readonly https://www.googleapis.com/auth/admin.directory.userschema.readonly'
const REDIRECT_URI = `${window.location.origin}/oauth/callback`
const ssoProviderOptions = ssoProviderOption()

const ssoUserImportListRef = ref(null)
const userImportConfigFormRef = ref(null)
const searchTerm = ref('')
const isSchedulerEditing = ref(false)
const testProcessing = ref(false)
const defaultData = ref({})
const tableColumns = [
  { name: t('name'), key: 'name' },
  { name: __t('sso_provider'), key: 'ssoProvider' },
  { name: tc('identity_provider'), key: 'ssoConfigId' },
  {
    name: t('schedule_type'),
    key: 'frequency',
  },
  {
    name: t('proxy_server'),
    key: 'proxyConfigId',
  },
  { name: __t('execution_status'), key: 'executionStatus' },
  { name: __t('enabled'), key: 'enabled' },
  {
    name: tc('action', 2),
    key: 'actions',
    width: '180px',
  },
]
const processing = ref(false)

function canTestConnection(data) {
  return IsEqual(
    {
      clientId: data.clientId,
      clientSecret: data.clientSecret,
    },
    {
      clientId: defaultData.value.clientId,
      clientSecret: defaultData.value.clientSecret,
    }
  )
}

function updateDefaultData(data) {
  defaultData.value = data
}

function refresh() {
  ssoUserImportListRef.value.refresh()
}

function getSsoUserImports(limit, offset) {
  return searchSsoUserImportConfigurationsApi({ name: searchTerm.value }, limit, offset)
}

function deleteSsoUserImport({ id }) {
  return deleteSsoUserImportConfigurationsApi(id).then((data) => {
    // this.refresh()
    return data
  })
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

function updateSsoUserImport(data) {
  // Google Workspace OAuth constants
  if (
    data.ssoProvider === GOOGLE_WORKSPACE &&
    !canTestConnection(data) &&
    !isSchedulerEditing.value
  ) {
    if (userImportConfigFormRef.value && !userImportConfigFormRef.value.isAllMappingFieldsValid()) {
      window.$errorNotification({
        message: t('error'),
        description: t('mapping_fields_are_required'),
      })
      return
    }
    processing.value = true
    localStorage.removeItem('app:oauth.code')
    let updatedData = { ...data }
    const urlScope = encodeURIComponent(GOOGLE_SCOPE)
    const oauthUrlWindow = window.open(
      `${GOOGLE_AUTH_URL}?client_id=${updatedData.clientId}&redirect_uri=${REDIRECT_URI}&scope=${urlScope}&response_type=code&access_type=offline&prompt=consent`,
      '_blank'
    )
    return getCode().then((oauthCode) => {
      updatedData = {
        ...updatedData,
        code: oauthCode,
      }
      if (oauthCode && typeof oauthCode === 'string') {
        oauthUrlWindow.close()
      }
      return updateSsoUserImportConfigurationsApi(updatedData)
        .then((d) => {
          processing.value = false
          return d
        })
        .catch((e) => {
          processing.value = false
        })
    })
  } else {
    if (
      data.ssoProvider === GOOGLE_WORKSPACE &&
      userImportConfigFormRef.value &&
      !userImportConfigFormRef.value.isAllMappingFieldsValid()
    ) {
      window.$errorNotification({
        message: t('error'),
        description: t('mapping_fields_are_required'),
      })
      return
    }
    processing.value = true
    return updateSsoUserImportConfigurationsApi(data)
      .then((d) => {
        processing.value = false
        return d
      })
      .catch((e) => {
        processing.value = false
      })
  }
}

function toggleSsoUserImport(id, disabled) {
  return toggleSsoUserImportConfigurationsApi(id, disabled).then((d) => {
    refresh()
  })
}

function addSsoUserImport(data) {
  processing.value = true
  if (data.ssoProvider === GOOGLE_WORKSPACE) {
    localStorage.removeItem('app:oauth.code')
    let updatedData = { ...data }
    const urlScope = encodeURIComponent(GOOGLE_SCOPE)
    const oauthUrlWindow = window.open(
      `${GOOGLE_AUTH_URL}?client_id=${updatedData.clientId}&redirect_uri=${REDIRECT_URI}&scope=${urlScope}&response_type=code&access_type=offline&prompt=consent`,
      '_blank'
    )
    return getCode().then((oauthCode) => {
      updatedData = {
        ...updatedData,
        code: oauthCode,
      }
      if (oauthCode && typeof oauthCode === 'string') {
        oauthUrlWindow.close()
      }
      return createSsoUserImportConfigurationsApi(updatedData)
        .then((data) => {
          processing.value = false
          return data
        })
        .catch((e) => {
          processing.value = false
        })
    })
  } else {
    const requestData = { ...data }
    return createSsoUserImportConfigurationsApi(requestData)
      .then((data) => {
        processing.value = false
        return data
      })
      .catch((e) => {
        processing.value = false
      })
  }
}

function handleEditScheduler(editFn) {
  isSchedulerEditing.value = true
  editFn()
}

function handleImportUser(ssoProvider, id) {
  return getImportUserApi(ssoProvider, id).then(() => {
    refresh()
  })
}

function testConnection(data) {
  testProcessing.value = true
  testSsoUserImportConfigurationApi(data.ssoProvider, data).finally(
    () => (testProcessing.value = false)
  )
}
</script>
