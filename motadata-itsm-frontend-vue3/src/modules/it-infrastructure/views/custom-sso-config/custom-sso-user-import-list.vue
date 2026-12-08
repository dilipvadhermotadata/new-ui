<template>
  <FlotoCrudContainer
    ref="customSsoUserImportListRef"
    as-table
    prepend-new-item
    :fetch-fn="getSsoUserImports"
    :delete-fn="deleteSsoUserImport"
    :create-fn="addSsoUserImport"
    :update-fn="updateSsoUserImport"
    :columns="tableColumns"
    :default-item="{ blockUnFoundUser: true, enabled: true }"
    scrollable
    :use-padding="false"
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
      <CustomSsoUserSyncForm v-else :form-data="userImport" :reset-form="resetForm" />
    </template>
    <template v-slot:form-actions="{ submit, cancel, item, processing, validate }">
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
    <template v-slot:frequency="{ item }">
      <td class="text-ellipsis">
        {{ tc(item.frequency === 'interval' ? 'hourly' : item.frequency || __t('not_scheduled')) }}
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
          @change="update({ ...item, enabled: $event }, true)"
        />
      </td>
    </template>
    <template v-slot:actions="{ item, remove, edit }">
      <td class="text-ellipsis">
        <div class="flex justify-left items-center">
          <CustomSssoUserSyncHistoryDrawer :resource-id="item.id" />
          <ImportLdapUser v-if="item.enabled" class="mr-1" @done="handleImportUser(item.id)" />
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
import {
  searchCustomSsoUserSyncApi,
  deleteCustomSsoUserSyncApi,
  updateCustomSsoUserSyncApi,
  createCustomSsoUserSyncApi,
  getCustomSsoSyncUserApi,
} from '../../api/custom-sso-user-sync-api'
import CustomSsoUserSyncForm from '../../components/custom-sso-user-sync/custom-sso-user-sync-form.vue'
import UserImportScheduleForm from '../../components/user-import-config/user-import-schedule-tab.vue'
import ImportLdapUser from '../../components/import-ldap-user-btn.vue'
import CustomSssoUserSyncHistoryDrawer from '../../components/custom-sso-user-sync/custom-sso-user-sync-history-drawer.vue'

defineOptions({ name: 'CustomSsoUserImportList' })

const { t, tc, __t } = useI18n()

const customSsoUserImportListRef = ref(null)
const searchTerm = ref('')
const isSchedulerEditing = ref(false)
const testProcessing = ref(false)
const tableColumns = [
  { name: t('name'), key: 'name' },
  {
    name: t('schedule_type'),
    key: 'frequency',
  },
  { name: __t('execution_status'), key: 'executionStatus' },
  { name: __t('enabled'), key: 'enabled' },
  {
    name: tc('action', 2),
    key: 'actions',
    width: '180px',
  },
]

function refresh() {
  customSsoUserImportListRef.value.refresh()
}

function getSsoUserImports(limit, offset) {
  return searchCustomSsoUserSyncApi({ name: searchTerm.value }, limit, offset)
}

function deleteSsoUserImport({ id }) {
  return deleteCustomSsoUserSyncApi(id).then((data) => {
    // this.refresh()
    return data
  })
}

function updateSsoUserImport(data) {
  return updateCustomSsoUserSyncApi(data).then((d) => {
    // this.refresh()
    return d
  })
}

function addSsoUserImport(data) {
  const requestData = { ...data }
  return createCustomSsoUserSyncApi(requestData).then((data) => {
    // this.refresh()
    return data
  })
}

function handleEditScheduler(editFn) {
  isSchedulerEditing.value = true
  editFn()
}

function handleImportUser(id) {
  return getCustomSsoSyncUserApi(id).then(() => {
    refresh()
  })
}
</script>
