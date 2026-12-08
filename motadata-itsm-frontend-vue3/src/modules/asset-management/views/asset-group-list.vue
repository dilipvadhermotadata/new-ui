<template>
  <AdminPage remove-scroll>
    <FlotoCrudContainer
      as-table
      prepend-new-item
      :fetch-fn="getAssetGroups"
      :delete-fn="deleteAssetGroup"
      :create-fn="addAssetGroup"
      :update-fn="updateAssetGroup"
      :columns="tableColumns"
    >
      <template #add-controls="{ create, refreshList }">
        <MRow class="mb-4 px-4" :gutter="0">
          <MCol :size="6">
            <MInput
              v-model="searchTerm"
              class="search-box"
              :placeholder="t('search')"
              @update:model-value="refreshList"
            >
              <template #prefix>
                <MIcon name="search" />
              </template>
            </MInput>
          </MCol>
          <MCol :size="6" class="m-align-button">
            <FlotoLink
              id="import-btn"
              variant="default"
              :to="
                getModuleRoute('import-csv-batch', '', {
                  params: {
                    moduleName:
                      moduleName === Constants.CMDB ? Constants.CI_GROUP : Constants.ASSET_GROUP,
                  },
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
            <ExportButton
              :button-text="t('export')"
              :header="t('export')"
              :file-name="tc(`${type}_group`, 2)"
              :options="exportFormatOptions"
              :allow-password-protected="false"
              :default-data="{ exportFormat: 'csv' }"
              :download-fn="handleExport"
            >
              <template v-slot:trigger>
                <MTooltip>
                  <template v-slot:trigger>
                    <MButton
                      shape="circle"
                      variant="neutral-lighter"
                      :shadow="false"
                      class="mr-2"
                      :aria-label="t('export')"
                    >
                      <MIcon name="file-export" />
                    </MButton>
                  </template>
                  {{ t('export') }}
                </MTooltip>
              </template>
            </ExportButton>
            <MButton variant="primary" @click="create">
              {{ t('create_value_group', { value: tc(`${type}`) }) }}
            </MButton>
          </MCol>
        </MRow>
      </template>
      <template #form-header="{ item }">
        {{
          t(item.id ? 'edit_value_group' : 'create_value_group', {
            value: tc(`${type}`),
          })
        }}
      </template>
      <template #form-items="{ item: assetGroup }">
        <AssetGroupForm :form-data="assetGroup" :module-name="moduleName" />
      </template>
      <template #form-actions="{ submit, cancel, item, processing }">
        <MButton id="update-create-btn" :loading="processing" @click="submit">
          {{ t(item.id ? 'update' : 'create') }}
        </MButton>
        <MButton id="cancel-btn" variant="default" @click="cancel">
          {{ t('cancel') }}
        </MButton>
      </template>
      <template #name="{ item, edit }">
        <td class="resource-link">
          <FlotoAnchorLink @click="edit">
            {{ item.name }}
          </FlotoAnchorLink>
        </td>
      </template>
      <template #owner="{ item }">
        <td class="text-ellipsis">
          <FlotoTechnicianPicker :model-value="item.owner" disabled />
        </td>
      </template>
      <template #description="{ item }">
        <td class="text-ellipsis">
          {{ item.description }}
        </td>
      </template>
      <template #actions="{ item, remove, edit }">
        <td>
          <div class="flex justify-left items-center">
            <FlotoDrawer
              :open="currentSelectedItemId === item.id"
              class="flex"
              width="65%"
              @hide="currentSelectedItemId = null"
            >
              <template #title>
                {{
                  t('value_of_name', {
                    value: tc(moduleName === Constants.CMDB ? 'ci' : 'asset'),
                    name: item.name,
                  })
                }}
              </template>
              <template #trigger>
                <MTooltip>
                  <template #trigger>
                    <MButton
                      variant="transparent"
                      :shadow="false"
                      class="small-icon-button"
                      @click="currentSelectedItemId = item.id"
                    >
                      <MIcon size="lg" name="eye" />
                    </MButton>
                  </template>
                  {{
                    t('view_value', {
                      value: tc(moduleName === Constants.CMDB ? 'ci' : 'asset'),
                    })
                  }}
                </MTooltip>
              </template>
              <AssetList
                v-if="moduleName === Constants.CMDB"
                :module-name="Constants.CMDB"
                searchable
                :selectable="false"
                :fetch-fn="getAssetFromAssetGroupId"
              />
              <AssetSelectionContainer
                v-else
                searchable
                :selectable="false"
                :asset-group-id="item.id"
                :fetch-fn="getAssetFromAssetGroupId"
                is-consumable-asset-supported
              />
              <template #actions="{ hide }">
                <MButton id="done-btn" variant="default" @click="hide">
                  {{ t('done') }}
                </MButton>
              </template>
            </FlotoDrawer>

            <MTooltip :class="{ invisible: !item.canEdit }">
              <template #trigger>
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
              :message="t('confirm_delete_item', { item: tc(`${type}_group`) })"
              @confirm="remove"
            />
          </div>
        </td>
      </template>
    </FlotoCrudContainer>
  </AdminPage>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRoute } from 'vue-router'
import Constants from '@constants'
import { useI18n } from '@/composables/useI18n'
import { useModules } from '@/composables/useModules'
import { transformSearchCriteriaForServer } from '@/data/search'
import { searchAssetsApi } from '@/modules/asset/asset-api'
import AssetSelectionContainer from '@/components/relation/asset-selection-container.vue'
import AssetList from '@/components/item-selection-list/asset-list.vue'
import AssetGroupForm from '../components/asset-group-form.vue'
import {
  getAssetGroupsApi,
  deleteAssetGroupApi,
  updateAssetGroupApi,
  createAssetGroupApi,
} from '../api/asset-group-api'
import ExportButton from '@/modules/reports/components/export-button.vue'
import {
  buildAssetGroupExportRows,
  exportBlobFn,
  exportFormatOptions as buildExportFormatOptions,
} from '@/data/export-rows'

defineOptions({ name: 'AssetGroupList' })

const { t, tc } = useI18n()
const route = useRoute()
const { getModuleRoute } = useModules()

const moduleName = route.query.moduleName
const type = moduleName === Constants.CMDB ? 'ci' : 'asset'

const searchTerm = ref('')
const currentSelectedItemId = ref(null)

const tableColumns = [
  { name: t('name'), key: 'name' },
  { name: t('owner'), key: 'owner' },
  { name: t('description'), key: 'description' },
  { name: tc('action', 2), key: 'actions', width: '220px' },
]

function getAssetGroups(limit, offset) {
  return getAssetGroupsApi(moduleName, { name: searchTerm.value }, limit, offset)
}

function deleteAssetGroup({ id }) {
  return deleteAssetGroupApi(moduleName, id, type)
}

function updateAssetGroup(data) {
  return updateAssetGroupApi(moduleName, data, type)
}

function addAssetGroup(data) {
  const requestData = { ...data, enabled: true }
  return createAssetGroupApi(moduleName, requestData, type)
}

function getAssetFromAssetGroupId(assetModuleName, criterias, limit, offset) {
  const q = transformSearchCriteriaForServer(assetModuleName, {
    operator: { value: 'equal' },
    paramName: assetModuleName === Constants.CMDB ? 'ciGroupId' : 'assetGroupId',
    value: currentSelectedItemId.value,
    valueType: 'long',
    paramType: 'db',
  })
  criterias.quals.push(q)
  return searchAssetsApi(assetModuleName, criterias, limit, offset)
}

const exportFormatOptions = computed(() => buildExportFormatOptions())
const handleExport = exportBlobFn(() => buildAssetGroupExportRows(moduleName))
</script>
