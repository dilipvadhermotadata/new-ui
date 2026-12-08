<template>
  <AdminPage remove-scroll>
    <FlotoCrudContainer
      :fetch-fn="getAnnouncements"
      :create-fn="createAnnouncement"
      :update-fn="updateAnnouncement"
      :delete-fn="removeAnnouncement"
      :default-item="defaultItem"
      scrollable
      :use-padding="false"
      as-table
      prepend-new-item
      :columns="columns"
    >
      <template #add-controls="{ refreshList, create, items }">
        <div class="!flex !justify-end !mx-3">
          <MRow :gutter="16">
            <MCol class="flex">
              <ExportDrawer
                v-if="(items || []).length > 0"
                :module-name="moduleName"
                :default-selected-columns="defaultSelectedColumns"
                :create-fn="handleExportSubmit"
              >
                <template #trigger="{ open }">
                  <MTooltip>
                    <template #trigger>
                      <MButton
                        shape="circle"
                        variant="neutral-lighter"
                        :shadow="false"
                        class="mx-1"
                        @click="open"
                      >
                        <MIcon name="file-export" size="md" />
                      </MButton>
                    </template>
                    {{ t('export') }}
                  </MTooltip>
                </template>
              </ExportDrawer>
              <ExportButton
                v-if="(items || []).length > 0"
                :button-text="t('download')"
                class="mx-1"
                :header="t('download')"
                :options="[
                  { text: t('excel'), value: 'excel' },
                  { text: t('csv'), value: 'csv' },
                ]"
                :default-data="{ exportFormat: 'excel' }"
                :download-fn="handleDownloadAnnouncement"
              >
                <template #trigger>
                  <MTooltip>
                    <template #trigger>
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
              <MButton class="ml-1" @click="create">
                {{ t('create_announcement') }}
              </MButton>
            </MCol>
          </MRow>
        </div>
        <MRow :gutter="0" class="my-2 mx-3">
          <MCol :size="12">
            <FlotoSearchBar
              ref="searchBarRef"
              class="mb-2"
              :allow-save-search="false"
              :persist-criteria="false"
              :module-name="moduleName"
              :exclude-search-params="!enableMsp ? ['sPortalCompanyIds'] : []"
              @change="applyCriteria($event, refreshList)"
            />
          </MCol>
        </MRow>
      </template>
      <template #form-header="{ item }">
        {{ t('value_announcement', { value: t(item.id ? 'edit' : 'add') }) }}
      </template>
      <template #form-items="{ item: announcement }">
        <AnnouncementForm :announcement="announcement" :disabled="!!announcement.id" />
      </template>
      <template #form-actions="{ submit, cancel, item, processing }">
        <MButton id="add-update-btn" :loading="processing" @click="submit">
          {{ t(item.id ? 'update' : 'add') }}
        </MButton>
        <MButton id="cancel-btn" variant="default" @click="cancel">
          {{ t('cancel') }}
        </MButton>
      </template>
      <template #name="{ item, edit }">
        <td class="resource-link">
          <FlotoAnchorLink @click="edit(undefined)">
            {{ item.name }}
          </FlotoAnchorLink>
        </td>
      </template>
      <template #startAt="{ item }">
        <td class="text-ellipsisi">
          {{ datetime(item.startTime) }}
        </td>
      </template>
      <template #endAt="{ item }">
        <td class="text-ellipsis">
          {{ datetime(item.endTime) }}
        </td>
      </template>
      <template #supportPortalPermission="{ item }">
        <td class="text-ellipsis">
          <template v-if="item.supportPortalPermission">
            {{
              (
                supportPortalPermissionOptions.find(
                  (x) => x.key === item.supportPortalPermission
                ) || {}
              ).text
            }}
          </template>
          <template v-else> --- </template>
        </td>
      </template>
      <template #technicianPortalPermission="{ item }">
        <td class="text-ellipsis">
          <template v-if="item.technicianPortalPermission">
            {{
              (
                technicianPortalPermissionOptions.find(
                  (x) => x.key === item.technicianPortalPermission
                ) || {}
              ).text
            }}
          </template>
          <template v-else> --- </template>
        </td>
      </template>
      <template #sPortalCompanyIds="{ item }">
        <td class="text-ellipsis">
          <CompanyPicker
            v-if="(item.sPortalCompanyIds || []).length"
            :model-value="item.sPortalCompanyIds"
            disabled
            multiple
            placeholder="---"
          />
          <span v-else>---</span>
        </td>
      </template>
      <template #enabled="{ item, update }">
        <td align="center">
          <MSwitch
            :checked="item.enabled"
            size="small"
            class="mr-2"
            :disabled="!item.canEdit"
            @change="
              update({
                id: item.id,
                disabled: !$event,
              })
            "
          />
        </td>
      </template>
      <template #actions="{ item, remove, edit }">
        <td>
          <div class="flex items-center">
            <FlotoAnchorLink v-if="item.canEdit" :aria-label="t('edit')" @click="edit">
              <MTooltip>
                <template #trigger>
                  <MButton variant="transparent" class="small-icon-button cursor-pointer">
                    <MIcon name="pencil" size="lg" />
                  </MButton>
                </template>
                {{ t('edit') }}
              </MTooltip>
            </FlotoAnchorLink>
            <FlotoDeleteBtn
              only-icon
              size="lg"
              :class="{ invisible: !item.canDelete }"
              :message="t('confirm_delete_item', { item: tc('announcement') })"
              @confirm="remove"
            />
          </div>
        </td>
      </template>
    </FlotoCrudContainer>
  </AdminPage>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
import ExportDrawer from '@/components/export/export-drawer.vue'
import ExportButton from '@/modules/reports/components/export-button.vue'
import CompanyPicker from '@/components/data-picker/company-picker.vue'
import { getEncryptedPassword } from '@/utils/password'
import { useAuthComputed } from '@/state/auth/helpers'
import { useMspConfigComputed } from '@/state/msp-config/helpers'
import { usePreferenceComputed } from '@/state/preference/helpers'
import {
  getAnnouncementsApi,
  updateAnnouncementApi,
  removeAnnouncementApi,
  createAnnouncementApi,
  toggleEnableApi,
  exportDataApi,
} from '../announcement-api'
import AnnouncementForm from '../components/announcement-form.vue'
import { downloadApi } from '@/modules/reports/reports-api'
import {
  SupportPortalPermissionOptions,
  TechnicianPortalPermissionOptions,
} from '../helpers/announcement-permissions'
import datetime from '@/filters/datetime'
import { useUserGroupMethods } from '@/state/user-group/helpers'

defineOptions({ name: 'Announcement' })

const { t, tc } = useI18n()
const { enableMsp } = useMspConfigComputed()
const { attachmentPassword } = usePreferenceComputed()
const userGroupMethods = useUserGroupMethods()

const moduleName = Constants.ANNOUNCEMENT
const defaultSelectedColumns = [
  'name',
  'startTime',
  'endTime',
  'cportalPermission',
  'technicianPortalPermission',
  'disabled',
  'sPortalCompanyIds',
  'announcementStatus',
]
const defaultItem = {
  sendAsEmail: false,
}
const supportPortalPermissionOptions = SupportPortalPermissionOptions()
const technicianPortalPermissionOptions = TechnicianPortalPermissionOptions()

const searchCriterias = ref({
  quals: [],
  type: 'FlatQualificationRest',
})

const columns = computed(() => {
  return [
    { name: t('subject'), key: 'name' },
    { name: t('start_date'), key: 'startAt' },
    { name: t('end_date'), key: 'endAt' },
    {
      name: tc('support_portal_permission', 2),
      key: 'supportPortalPermission',
    },
    {
      name: tc('technician_portal_permission', 2),
      key: 'technicianPortalPermission',
    },
    ...(enableMsp.value
      ? [
          {
            name: tc('company'),
            key: 'sPortalCompanyIds',
            width: '100px',
          },
        ]
      : []),
    { name: t('enabled'), key: 'enabled', width: '80px' },
    { name: t('status'), key: 'status', width: '90px' },
    {
      name: tc('action', 2),
      key: 'actions',
      width: '120px',
    },
  ]
})

function getAnnouncements(limit, offset) {
  return getAnnouncementsApi({}, searchCriterias.value, limit, offset)
}

function updateAnnouncement(data) {
  if (Object.keys(data).length === 2) {
    return toggleEnableApi(data.id, data)
  }
  return updateAnnouncementApi(data)
}

function removeAnnouncement(data) {
  return removeAnnouncementApi(data)
}

function createAnnouncement(data) {
  return createAnnouncementApi(data)
}

function getAvailableAttachmentPassword(data) {
  const availableAttachmentPassword = data.protectedPassword
    ? getEncryptedPassword(data.protectedPassword)
    : getEncryptedPassword(attachmentPassword.value)
  return data.enabled ? availableAttachmentPassword : ''
}

function handleExportSubmit(data, action) {
  const requestData = {}
  requestData.model = moduleName
  requestData.exportFormat = data.exportFormat
  requestData.enabled = data.enabled
  requestData.attachmentPassword = getAvailableAttachmentPassword(data)
  const requestedColumns = []
  data.columns.forEach((c, i) => requestedColumns.push({ propKey: c, orderNumber: i + 1 }))
  requestData.columns = requestedColumns
  requestData.qualification = searchCriterias.value
  return exportDataApi(requestData)
}

function handleDownloadAnnouncement(data) {
  const requestData = {}
  requestData.model = moduleName
  requestData.exportFormat = data.exportFormat
  requestData.enabled = data.enabled
  requestData.attachmentPassword = getAvailableAttachmentPassword(data)
  const requestedColumns = []
  defaultSelectedColumns.forEach((c, i) =>
    requestedColumns.push({ propKey: c, orderNumber: i + 1 })
  )
  requestData.columns = requestedColumns
  requestData.qualification = searchCriterias.value
  return downloadApi(moduleName, requestData)
}

function applyCriteria(searchCriteria, refreshList) {
  searchCriterias.value = searchCriteria
  refreshList()
}
onMounted(() => {
  userGroupMethods.fetchRequesterGroups()
  userGroupMethods.fetchTechnicianGroups()
})
</script>
