<template>
  <AdminPage :remove-scroll="true">
    <FlotoCrudContainer
      ref="crudContainerRef"
      as-table
      :columns="tableColumns"
      :fetch-fn="fetchImages"
      :update-fn="updateImage"
      :delete-fn="deleteImage"
    >
      <template #add-controls="{ refreshList, items }">
        <MRow :gutter="0" class="mb-4 mx-2 items-center">
          <MCol :size="8">
            <FlotoSearchBar
              :allow-keywords="false"
              :allow-save-search="false"
              :persist-criteria="true"
              prevent-supported-api
              :module-name="constants.OS_IMAGE"
              @change="applyCriteria($event, refreshList)"
            />
          </MCol>
          <MCol :size="4" class="m-align-button">
            <ExportDrawer
              v-if="(items || []).length > 0"
              :module-name="constants.OS_IMAGE"
              :create-fn="handleExportSubmit"
            >
              <template #trigger="{ open }">
                <MTooltip>
                  <template #trigger>
                    <MButton
                      variant="neutral-lighter"
                      class="text-neutral mx-1"
                      :shadow="false"
                      shape="circle"
                      :aria-label="t('export')"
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
              :header="`${t('download')}`"
              :file-name="tc('image', 2)"
              :options="[
                { text: t('excel'), value: 'excel' },
                { text: t('csv'), value: 'csv' },
              ]"
              :default-data="{ exportFormat: 'excel' }"
              :download-fn="handleDownload"
            >
              <template #trigger>
                <MTooltip>
                  <template #trigger>
                    <MButton
                      shape="circle"
                      variant="neutral-lighter"
                      :shadow="false"
                      :aria-label="t('download')"
                    >
                      <MIcon name="download" size="md" />
                    </MButton>
                  </template>
                  {{ t('download') }}
                </MTooltip>
              </template>
            </ExportButton>
            <MTooltip>
              <template #trigger>
                <MButton
                  variant="neutral-lighter"
                  shape="circle"
                  :shadow="false"
                  class="mx-1"
                  @click="refreshList"
                >
                  <MIcon name="sync" size="md" />
                </MButton>
              </template>
              {{ t('refresh') }}
            </MTooltip>
            <FlotoLink as-button :to="getModuleRoute('os-deployment', 'image-add')">
              {{ t('add_module', { module: t('image_singular') }) }}
            </FlotoLink>
          </MCol>
        </MRow>
      </template>

      <template #name="{ item }">
        <td>
          <span class="resource-name-pill">{{ item.name }}</span>
        </td>
      </template>

      <template #displayName="{ item }">
        <td class="text-ellipsis" :title="item.displayName">{{ item.displayName }}</td>
      </template>

      <template #size="{ item }">
        <td>{{ bytesToSize(item.size) }}</td>
      </template>

      <template #osVersion="{ item }">
        <td>{{ item.osVersion || '---' }}</td>
      </template>

      <template #architecture="{ item }">
        <td>
          <ArchitecturePicker
            :model-value="item.architecture"
            :as-input="false"
            disabled
            placeholder="---"
          />
        </td>
      </template>

      <template #imagePath="{ item }">
        <td class="text-ellipsis" :title="item.imagePath">{{ item.imagePath }}</td>
      </template>

      <template #pathType="{ item }">
        <td class="text-ellipsis">{{ pathTypeLabel(item.pathType) }}</td>
      </template>

      <template #sharedDriveUsername="{ item }">
        <td class="text-ellipsis">{{ item.sharedDriveUsername || '---' }}</td>
      </template>

      <template #createdBy="{ item }">
        <td>
          <FlotoUserDrawer show-avatar :user-id="item.createdById" />
        </td>
      </template>

      <template #actions="{ remove, edit }">
        <td>
          <MTooltip>
            <template #trigger>
              <a class="mx-1 cursor-pointer" :aria-label="t('edit')" @click="edit">
                <MIcon name="pencil" size="lg" />
              </a>
            </template>
            {{ t('edit') }}
          </MTooltip>
          <FlotoDeleteBtn
            only-icon
            size="lg"
            :message="t('confirm_delete_item', { item: t('image_singular') })"
            @confirm="remove"
          />
        </td>
      </template>

      <template #form="{ editingItem, submit, cancel }">
        <ImageEditDrawer
          :open="!!editingItem"
          :edit-item="editingItem"
          :loading="imageSaving"
          @close="cancel"
          @save="(data) => handleImageSave(data, submit)"
        />
      </template>
    </FlotoCrudContainer>
  </AdminPage>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useModules } from '@/composables/useModules'
import { usePersistedSearch } from '@/composables/usePersistedSearch'
import { searchImagesApi, updateImageApi, deleteImageApi } from '../../os-deployment-api'
import ImageEditDrawer from '../../components/image-edit-drawer.vue'
import constants from '@/constants'
import { exportDataApi } from '@/modules/ticket/ticket-api'
import { downloadApi } from '@/modules/reports/reports-api'
import { getEncryptedPassword } from '@/utils/password'
import { bytesToSize } from '@/filters/bytes'
import { usePreferenceComputed } from '@/state/preference/helpers'
import ExportDrawer from '@/components/export/export-drawer.vue'
import ExportButton from '@/modules/reports/components/export-button.vue'
import ArchitecturePicker from '@/components/data-picker/architecture-picker.vue'

defineOptions({ name: 'ImageList' })

const { t, tc } = useI18n()
const { getModuleRoute } = useModules()
const preferenceComputed = usePreferenceComputed()

const searchCriteria = ref(usePersistedSearch(constants.OS_IMAGE))
const imageSaving = ref(false)

const attachmentPassword = preferenceComputed.attachmentPassword
function pathTypeLabel(pathType) {
  if (pathType === 'private') return t('private')
  if (pathType === 'public') return t('public')
  return '---'
}

const tableColumns = [
  { name: t('id'), key: 'name', width: '150px' },
  { name: t('name'), key: 'displayName' },
  { name: t('size'), key: 'size', width: '100px' },
  { name: t('os_version'), key: 'osVersion', width: '130px' },
  { name: t('architecture'), key: 'architecture', width: '120px' },
  { name: t('storage_path'), key: 'imagePath' },
  { name: t('path_type'), key: 'pathType', width: '120px' },
  { name: t('credentials'), key: 'sharedDriveUsername', width: '200px' },
  { name: t('created_by'), key: 'createdBy', width: '150px' },
  { name: tc('action', 2), key: 'actions', width: '100px' },
]

function fetchImages(limit, offset, sortedColumn) {
  return searchImagesApi(searchCriteria.value, limit, offset, sortedColumn)
}

function deleteImage({ id }) {
  return deleteImageApi(id)
}

function updateImage(data) {
  return updateImageApi(data)
}

async function handleImageSave(data, submit) {
  imageSaving.value = true
  try {
    await submit(data)
  } finally {
    imageSaving.value = false
  }
}

function applyCriteria(criteria, refreshList) {
  searchCriteria.value = criteria || []
  refreshList()
}

function getAvailableAttachmentPassword(data) {
  const pwd = data.protectedPassword
    ? getEncryptedPassword(data.protectedPassword)
    : getEncryptedPassword(attachmentPassword.value)
  return data.enabled ? pwd : ''
}

function currentQualification() {
  const quals = (searchCriteria.value || {}).quals || []
  return quals.length ? searchCriteria.value : undefined
}

function handleExportSubmit(data) {
  const qualification = currentQualification()
  const requestedColumns = (data.columns || []).map((c, i) => ({
    propKey: c,
    orderNumber: i + 1,
  }))
  return exportDataApi({
    model: constants.OS_IMAGE,
    exportFormat: data.exportFormat,
    enabled: data.enabled,
    attachmentPassword: getAvailableAttachmentPassword(data),
    columns: requestedColumns,
    qualification,
  })
}

function handleDownload(data) {
  const qualification = currentQualification()
  const requestedColumns = tableColumns
    .filter((c) => c.key !== 'actions')
    .map((c, i) => ({ propKey: c.key, orderNumber: i + 1 }))
  return downloadApi(constants.OS_IMAGE, {
    model: constants.OS_IMAGE,
    exportFormat: data.exportFormat,
    enabled: data.enabled,
    attachmentPassword: getAvailableAttachmentPassword(data),
    columns: requestedColumns,
    qualification,
  })
}
</script>
