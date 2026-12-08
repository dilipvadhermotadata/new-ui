<template>
  <AdminPage :remove-scroll="true" :back-link="backLink">
    <template v-if="searchTitle" #title>
      <div class="inline-block text-neutral md-text-base flex-1">{{ searchTitle }}</div>
    </template>
    <FlotoCrudContainer
      ref="crudContainerRef"
      as-table
      :columns="tableColumns"
      :fetch-fn="fetchDeployments"
      :delete-fn="deleteDeployment"
    >
      <template #add-controls="{ refreshList, items }">
        <MRow :gutter="0" class="mb-4 mx-2 items-center">
          <MCol :size="8">
            <FlotoSearchBar
              v-if="!dashboardModuleName"
              :allow-keywords="false"
              :allow-save-search="false"
              :persist-criteria="true"
              prevent-supported-api
              :module-name="constants.OS_DEPLOYMENT"
              @change="applyCriteria($event, refreshList)"
            />
          </MCol>
          <MCol :size="4" class="m-align-button">
            <ExportDrawer
              v-if="(items || []).length > 0"
              :module-name="constants.OS_DEPLOYMENT"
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
              :file-name="tc('deployment', 2)"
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
            <FlotoLink
              v-if="!dashboardModuleName"
              as-button
              :to="getModuleRoute('os-deployment', 'deployment-create')"
            >
              {{ t('create_module', { module: t('deployment') }) }}
            </FlotoLink>
          </MCol>
        </MRow>
      </template>

      <template #name="{ item }">
        <td class="resource-link">
          <FlotoLink
            :to="
              getModuleRoute('os-deployment', 'deployment-detail', {
                params: { id: item.id },
              })
            "
          >
            <span class="resource-name-pill">{{ item.name }}</span>
          </FlotoLink>
        </td>
      </template>

      <template #displayName="{ item }">
        <td class="text-ellipsis" :title="item.displayName">{{ item.displayName }}</td>
      </template>

      <template #imageId="{ item }">
        <td class="text-ellipsis" :title="imageNameById[item.imageId] || ''">
          {{ imageNameById[item.imageId] || '---' }}
        </td>
      </template>

      <template #imagePathType="{ item }">
        <td class="text-ellipsis">{{ pathTypeLabel(item.imagePathType) }}</td>
      </template>

      <template #imageSharedDriveUsername="{ item }">
        <td class="text-ellipsis" :title="item.imageSharedDriveUsername || '---'">
          {{ item.imageSharedDriveUsername || '---' }}
        </td>
      </template>

      <template #deploymentType="{ item }">
        <td>{{ item.deploymentType || '---' }}</td>
      </template>

      <template #expiryTime="{ item }">
        <td>{{ item.passcodeExpiryDate || (item.expiryTime === 0 ? t('never') : '---') }}</td>
      </template>

      <template #passcode="{ item }">
        <td>
          <template v-if="item.isPasscodeExpired || !item.passcode">---</template>
          <MInput
            v-else
            :model-value="item.passcode"
            :type="visiblePasscodes[item.id] ? 'text' : 'password'"
            read-only
            class="max-w-48"
            size="small"
          >
            <template #suffix>
              <MIcon
                :name="visiblePasscodes[item.id] ? 'eye-slash' : 'eye'"
                size="lg"
                class="cursor-pointer text-neutral-light"
                @click="togglePasscode(item.id)"
              />
            </template>
          </MInput>
        </td>
      </template>

      <template #actions="{ item, remove }">
        <td>
          <div class="flex items-center">
            <FlotoLink
              :to="
                getModuleRoute('os-deployment', 'deployment-detail', {
                  params: { id: item.id },
                })
              "
            >
              <MTooltip>
                <template #trigger>
                  <MButton variant="transparent" class="small-icon-button">
                    <MIcon name="eye" size="lg" />
                  </MButton>
                </template>
                {{ t('view') }}
              </MTooltip>
            </FlotoLink>
            <FlotoDeleteBtn
              only-icon
              size="lg"
              :message="t('confirm_delete_item', { item: t('deployment') })"
              @confirm="remove"
            />
          </div>
        </td>
      </template>
    </FlotoCrudContainer>
  </AdminPage>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useModules } from '@/composables/useModules'
import { usePersistedSearch } from '@/composables/usePersistedSearch'
import {
  searchDeploymentTasksApi,
  deleteDeploymentTaskApi,
  searchImagesApi,
} from '../../os-deployment-api'
import constants from '@/constants'
import { exportDataApi } from '@/modules/ticket/ticket-api'
import { downloadApi } from '@/modules/reports/reports-api'
import { getEncryptedPassword } from '@/utils/password'
import { usePreferenceComputed } from '@/state/preference/helpers'
import ExportDrawer from '@/components/export/export-drawer.vue'
import ExportButton from '@/modules/reports/components/export-button.vue'

defineOptions({ name: 'DeploymentList' })

// Dashboard drill-down (KPI/widget) props; null in the normal admin route.
const props = defineProps({
  searchTitle: { type: String, default: null },
  dashboardModuleName: { type: String, default: null },
  defaultQualifications: { type: Object, default: null },
  backLink: { type: Object, default: undefined },
})

const { t, tc } = useI18n()
const { getModuleRoute } = useModules()
const preferenceComputed = usePreferenceComputed()

const searchCriteria = ref(usePersistedSearch(constants.OS_DEPLOYMENT))
const visiblePasscodes = reactive({})
const attachmentPassword = preferenceComputed.attachmentPassword

// Resolve imageId → display name once for the whole list. Previously each row rendered a
// disabled OsImagePicker that fetched the full image list on mount (N rows → N identical
// calls); one lookup here replaces that and lets the cell truncate + tooltip like the rest.
const imageNameById = ref({})

onMounted(async () => {
  try {
    const { items } = await searchImagesApi()
    imageNameById.value = (items || []).reduce((map, img) => {
      map[img.id] = img.displayName || img.name
      return map
    }, {})
  } catch {
    imageNameById.value = {}
  }
})
function pathTypeLabel(pathType) {
  if (pathType === 'private') return t('private')
  if (pathType === 'public') return t('public')
  return '---'
}

function togglePasscode(id) {
  visiblePasscodes[id] = !visiblePasscodes[id]
}

const tableColumns = [
  { name: t('id'), key: 'name', width: '80px' },
  { name: t('name'), key: 'displayName', width: '210px' },
  { name: t('image_name'), key: 'imageId', width: '160px' },
  { name: t('path_type'), key: 'imagePathType', width: '120px' },
  { name: t('credentials'), key: 'imageSharedDriveUsername', width: '200px' },
  { name: t('deployment_type'), key: 'deploymentType', width: '120px' },
  { name: t('expiry_after'), key: 'expiryTime', width: '160px' },
  { name: t('passcode'), key: 'passcode', width: '180px' },
  { name: tc('action', 2), key: 'actions', width: '120px' },
]

function fetchDeployments(limit, offset, sortedColumn) {
  return searchDeploymentTasksApi(currentQualification(), limit, offset, sortedColumn)
}

function currentQualification() {
  if (props.defaultQualifications) {
    return props.defaultQualifications
  }
  const quals = (searchCriteria.value || {}).quals || []
  return quals.length ? searchCriteria.value : undefined
}

function deleteDeployment({ id }) {
  return deleteDeploymentTaskApi(id)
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

function handleExportSubmit(data) {
  const qualification = currentQualification()
  const requestedColumns = (data.columns || []).map((c, i) => ({
    propKey: c,
    orderNumber: i + 1,
  }))
  return exportDataApi({
    model: constants.OS_DEPLOYMENT,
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
  return downloadApi(constants.OS_DEPLOYMENT, {
    model: constants.OS_DEPLOYMENT,
    exportFormat: data.exportFormat,
    enabled: data.enabled,
    attachmentPassword: getAvailableAttachmentPassword(data),
    columns: requestedColumns,
    qualification,
  })
}
</script>
