<template>
  <AdminPage :remove-scroll="true">
    <FlotoCrudContainer
      as-table
      :fetch-fn="getGroups"
      :delete-fn="deleteGroup"
      :columns="tableColumns"
    >
      <template v-slot:add-controls="{ items, refreshList }">
        <MRow :gutter="0" class="mx-2">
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
          <MCol :size="6" class="m-align-button mb-2">
            <FlotoLink
              id="import-btn"
              variant="default"
              :to="
                getModuleRoute('import-csv-batch', '', {
                  params: { moduleName: Constants.USER_GROUP },
                  query: { userType: route.params.groupType },
                })
              "
            >
              <MTooltip>
                <template v-slot:trigger>
                  <MButton shape="circle" variant="neutral-lighter" class="mx-1" :shadow="false">
                    <MIcon name="file-import" size="md" />
                  </MButton>
                </template>
                {{ t('import') }}
              </MTooltip>
            </FlotoLink>
            <template v-if="(items || []).length > 0">
              <ExportButton
                :button-text="t('export')"
                :header="t('export')"
                class="mx-1"
                :options="[
                  { text: t('excel'), value: 'excel' },
                  { text: t('csv'), value: 'csv' },
                ]"
                :default-data="{ exportFormat: 'excel' }"
                @submit="handleExportSubmit"
              >
                <template v-slot:trigger>
                  <MTooltip>
                    <template v-slot:trigger>
                      <MButton
                        shape="circle"
                        variant="neutral-lighter"
                        :aria-label="t('export')"
                        :shadow="false"
                      >
                        <MIcon name="file-export" size="md" />
                      </MButton>
                    </template>
                    {{ tc('export') }}
                  </MTooltip>
                </template>
              </ExportButton>
              <ExportButton
                :button-text="t('download')"
                class="mx-1"
                :header="t('download')"
                :options="[
                  { text: t('excel'), value: 'excel' },
                  { text: t('csv'), value: 'csv' },
                ]"
                :default-data="{ exportFormat: 'excel' }"
                :file-name="t('value_group', { value: tc(route.params.groupType) })"
                :download-fn="handleDownloadUserd"
              >
                <template v-slot:trigger>
                  <MTooltip>
                    <template v-slot:trigger>
                      <MButton
                        shape="circle"
                        variant="neutral-lighter"
                        :aria-label="t('download')"
                        :shadow="false"
                      >
                        <MIcon name="download" size="md" />
                      </MButton>
                    </template>
                    {{ tc('download') }}
                  </MTooltip>
                </template>
              </ExportButton>
            </template>
            <FlotoLink
              as-button
              class="mx-1"
              :to="
                getModuleRoute('user-groups', 'create', {
                  params: { groupType: route.params.groupType },
                })
              "
            >
              {{
                t('create_value_group', {
                  value: tc(route.params.groupType),
                })
              }}
            </FlotoLink>
          </MCol>
        </MRow>
      </template>
      <template v-slot:name="{ item }">
        <td class="resource-link">
          <FlotoLink
            :to="
              getModuleRoute('user-groups', 'edit', {
                params: { id: item.id, groupType: route.params.groupType },
              })
            "
          >
            {{ item.name }}
          </FlotoLink>
        </td>
      </template>
      <template v-slot:users="{ item }">
        <td>
          <span v-if="item.users.length === 0">
            {{ t('no_user_assigned') }}
          </span>
          <UsersAvatarList v-else :users="item.users" />
        </td>
      </template>
      <template v-slot:accessScopes="{ item }">
        <td>
          <AccessScopePicker
            v-if="item.accessScopes.length"
            :model-value="item.accessScopes"
            :options="accessScopeOptions"
            as-tag
            disabled
          />
          <span v-else>---</span>
        </td>
      </template>
      <template v-slot:actions="{ item, remove }">
        <td>
          <span class="flex items-center">
            <AdminAuditDrwawer module-name="user_group" :resource-id="item.id">
              <template v-slot:trigger>
                <MTooltip>
                  <template v-slot:trigger>
                    <MButton
                      variant="transparent"
                      :shadow="false"
                      class="small-icon-button cursor-pointer"
                    >
                      <MIcon name="history" size="lg" />
                    </MButton>
                  </template>
                  {{ tc('history') }}
                </MTooltip>
              </template>
              <template v-slot:title> {{ tc('history') }}: {{ item.name }} </template>
            </AdminAuditDrwawer>
            <FlotoLink
              :to="
                getModuleRoute('user-groups', 'edit', {
                  params: { id: item.id, groupType: route.params.groupType },
                })
              "
            >
              <MTooltip>
                <template v-slot:trigger>
                  <MButton
                    variant="transparent"
                    :shadow="false"
                    class="small-icon-button cursor-pointer"
                  >
                    <MIcon name="pencil" size="lg" />
                  </MButton>
                </template>
                {{ t('edit') }}
              </MTooltip>
            </FlotoLink>
            <FlotoDeleteBtn
              only-icon
              size="lg"
              :class="{ invisible: !item.canDelete }"
              :message="t('confirm_delete_item', { item: tc('group') })"
              @confirm="remove"
            />
          </span>
        </td>
      </template>
    </FlotoCrudContainer>
  </AdminPage>
</template>

<script setup>
import { ref } from 'vue'
import { useRoute } from 'vue-router'
import Constants from '@constants'
import { useI18n } from '@/composables/useI18n'
import { useModules } from '@/composables/useModules'
import { useAuthComputed } from '@/state/auth/helpers'
import { usePreferenceComputed } from '@/state/preference/helpers'
import { useUserGroupMethods } from '@/state/user-group/helpers'
import { getEncryptedPassword } from '@/utils/password'
import {
  buildRelationalQualificationStructure,
  buildFlatQualificationStructure,
} from '@/data/qualification'
import { getGroupsApi, deleteGroupApi, exportDataApi } from '../user-groups-api'
import { useAccessScopeMethods } from '@/state/access-scope/helpers'
import { downloadApi } from '@/modules/reports/reports-api'
import ExportButton from '@/modules/reports/components/export-button.vue'
import UsersAvatarList from '@/components/users-avatar-list.vue'
import AccessScopePicker from '@/components/data-picker/access-scope-picker.vue'
import AdminAuditDrwawer from '@/modules/organization/components/admin-audit/admin-audit-drawer.vue'

defineOptions({ name: 'UserGroupList' })

const { t, tc } = useI18n()
const route = useRoute()
const { getModuleRoute } = useModules()
const { user } = useAuthComputed()
const { attachmentPassword } = usePreferenceComputed()
const { fetchRequesterGroups, fetchTechnicianGroups } = useUserGroupMethods()

const tableColumns = [
  { name: t('name'), key: 'name', width: '200px' },
  { name: t('description'), key: 'description', width: '300px' },
  ...(route.params.groupType === 'technician'
    ? [
        {
          name: tc('technician', 2),
          key: 'users',
          width: '400px',
        },
        {
          name: tc('access_scope'),
          key: 'accessScopes',
          width: '250px',
        },
      ]
    : []),
  {
    name: tc('action', 2),
    key: 'actions',
    width: '120px',
  },
]
const searchTerm = ref('')

// One read per page for every row's picker, as on the technicians list, of the scopes those rows
// hold; without options each row's picker fetches every scope itself.
const accessScopeOptions = ref([])
const { resolveAccessScopesNow } = useAccessScopeMethods()
// Pages can change faster than the scope read answers; keep only the latest page's answer.
let scopeReadId = 0

function getGroups(limit, offset) {
  const quals = []
  if (searchTerm.value) {
    quals.push(
      buildRelationalQualificationStructure('name', 'contains', searchTerm.value, 'string', 'db')
    )
  }
  return getGroupsApi(route.params.groupType, { quals }, limit, offset).then((data) => {
    const ids = [...new Set((data?.items || []).flatMap((group) => group.accessScopes || []))]
    if (route.params.groupType === 'technician' && ids.length) {
      const current = ++scopeReadId
      // The store resolves disabled scopes too; the list shows enabled ones only.
      resolveAccessScopesNow(ids).then((items) => {
        if (current === scopeReadId)
          accessScopeOptions.value = items.filter((s) => s.enabled !== false)
      })
    }
    return data
  })
}

function deleteGroup({ id }) {
  return deleteGroupApi(route.params.groupType, id).then((response) => {
    if (route.params.groupType === 'requester') {
      fetchRequesterGroups({ force: true })
    } else if (route.params.groupType === 'technician') {
      fetchTechnicianGroups({ force: true })
    }
    return response
  })
}

function getAvailableAttachmentPassword(data) {
  const availableAttachmentPassword = data.protectedPassword
    ? getEncryptedPassword(data.protectedPassword)
    : getEncryptedPassword(attachmentPassword.value)
  return data.enabled ? availableAttachmentPassword : ''
}

function handleExportSubmit(data) {
  const quals = []
  quals.push(
    buildRelationalQualificationStructure('groupType', 'in', [route.params.groupType], 'enum', 'db')
  )
  if (searchTerm.value) {
    quals.push(
      buildRelationalQualificationStructure('name', 'contains', searchTerm.value, 'string', 'db')
    )
  }
  const qualification = buildFlatQualificationStructure(quals)
  const requestData = {}
  requestData.model = 'user_group'
  requestData.exportFormat = data.exportFormat
  requestData.enabled = data.enabled
  requestData.exportDisplayName = route.params.groupType
  requestData.attachmentPassword = getAvailableAttachmentPassword(data)
  const requestedColumns = [
    'user_group.name',
    'user_group.description',
    'users',
    ...(route.params.groupType === 'technician' ? ['user_group.accessScopeConfigs'] : []),
  ]
  requestData.columns = requestedColumns.map((c, i) => ({
    propKey: c,
    orderNumber: i + 1,
  }))
  requestData.qualification = qualification
  return exportDataApi(requestData)
}

function handleDownloadUserd(data) {
  const quals = []
  quals.push(
    buildRelationalQualificationStructure('groupType', 'in', [route.params.groupType], 'enum', 'db')
  )
  if (searchTerm.value) {
    quals.push(
      buildRelationalQualificationStructure('name', 'contains', searchTerm.value, 'string', 'db')
    )
  }
  const qualification = buildFlatQualificationStructure(quals)
  const requestData = {}
  requestData.model = 'user_group'
  requestData.exportFormat = data.exportFormat
  requestData.enabled = data.enabled
  requestData.exportDisplayName = route.params.groupType
  requestData.attachmentPassword = getAvailableAttachmentPassword(data)
  const requestedColumns = ['user_group.name', 'user_group.description', 'users']
  requestData.columns = requestedColumns.map((c, i) => ({
    propKey: c,
    orderNumber: i + 1,
  }))
  requestData.qualification = qualification
  return downloadApi('user_group', requestData)
}
</script>
