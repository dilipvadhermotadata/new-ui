<template>
  <AdminPage :remove-scroll="true">
    <FlotoCrudContainer
      ref="listRef"
      as-table
      sortable
      descending-sorting
      :fetch-fn="getManageBaseline"
      :create-fn="createManageBaseline"
      :delete-fn="deleteManageBaseline"
      :update-fn="updateManageBaseline"
      :bulk-update-fn="bulkUpdateBaseline"
      :columns="tableColumns"
      :per-page="1000"
      @drag-start="isDragging = true"
      @drag-end="isDragging = false"
    >
      <template #add-controls="{ create, refreshList }">
        <MRow class="mb-4 px-2" :gutter="0">
          <MCol :size="6">
            <FlotoSearchBar
              ref="searchBarRef"
              :allow-keywords="false"
              :allow-save-search="false"
              :persist-criteria="true"
              :module-name="constants.BASELINE"
              @change="applyCriteria($event, refreshList)"
            />
          </MCol>
          <MCol :size="6" class="!flex justify-end">
            <!-- mr-* not mx-*: the shell's page-gutter rule flattens `mx-` on non-button
                 elements, which would collapse the gap to these two buttons. -->
            <VarianceDetectionDrawer class="mr-2" style="display: inline-flex" />
            <FlotoLink as-button :to="getModuleRoute('asset-management', 'baseline-create')">
              {{ t('create_baseline') }}
            </FlotoLink>
          </MCol>
        </MRow>
      </template>
      <template #name="{ item }">
        <td class="text-ellipsis">
          <FlotoLink
            :to="
              getModuleRoute('asset-management', 'baseline-view', {
                params: { id: item.id },
              })
            "
            class="mr-2"
          >
            {{ item.name }}
          </FlotoLink>
        </td>
      </template>
      <template #assetTypeId="{ item }">
        <td class="resource-link">
          <div class="flex">
            <AssetTypeIcon :asset-type-id="item.assetTypeId" size="md" class="mr-2" />
            <FlotoAssetTypePicker :model-value="item.assetTypeId" disabled />
          </div>
        </td>
      </template>
      <template #createdAt="{ item }">
        <td class="text-ellipsis">
          <span v-if="item.createdAt">
            {{ datetime(item.createdAt) }}
          </span>
          <span v-else>---</span>
        </td>
      </template>
      <template #updatedAt="{ item }">
        <td class="text-ellipsis">
          <span v-if="item.updatedAt">{{ datetime(item.updatedAt) }}</span>
          <span v-else>---</span>
        </td>
      </template>
      <template #status="{ item }">
        <td class="text-ellipsis">
          <BaselineStatusPicker :model-value="item.status" disabled />
        </td>
      </template>
      <template #actions="{ item, remove }">
        <td>
          <div class="flex justify-left items-center">
            <MTooltip>
              <template #trigger>
                <MButton
                  variant="transparent"
                  :shadow="false"
                  class="small-icon-button cursor-move drag-handle"
                >
                  <MIcon name="arrows" size="lg" />
                </MButton>
              </template>
              {{ t('move') }}
            </MTooltip>
            <FlotoLink
              :to="
                getModuleRoute('asset-management', 'baseline-view', {
                  params: { id: item.id },
                })
              "
            >
              <MTooltip>
                <template #trigger>
                  <MButton variant="transparent" :shadow="false" class="small-icon-button">
                    <MIcon name="eye" size="lg" />
                  </MButton>
                </template>
                {{ t('view') }}
              </MTooltip>
            </FlotoLink>
            <FlotoLink
              v-if="item.status !== 'published'"
              :to="
                getModuleRoute('asset-management', 'baseline-edit', {
                  params: { id: item.id },
                })
              "
              :class="{ invisible: item.status === 'published' }"
            >
              <MTooltip>
                <template #trigger>
                  <MButton variant="transparent" :shadow="false" class="small-icon-button">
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
              :message="t('confirm_delete_item', { item: tc('baseline') })"
              @confirm="remove"
            />
          </div>
        </td>
      </template>
    </FlotoCrudContainer>
  </AdminPage>
</template>

<script setup>
import { ref } from 'vue'
import CloneDeep from 'lodash/cloneDeep'
import { useI18n } from '@/composables/useI18n'
import { useModules } from '@/composables/useModules'
import { usePersistedSearch } from '@/composables/usePersistedSearch'
import constants from '@/constants'
import datetime from '@/filters/datetime'
import AssetTypeIcon from '@/components/custom-icon/asset-type-icon.vue'
import BaselineStatusPicker from '@/components/data-picker/baseline-status-picker.vue'
import {
  getManageBaselineApi,
  createManageBaselineApi,
  deleteManageBaselineApi,
  updateManageBaselineApi,
  bulkUpdateBaselineApi,
} from '../../api/manage-baseline-api'
import VarianceDetectionDrawer from './variance-detection-drawer.vue'

defineOptions({ name: 'ManageBaselineList' })

const { t, tc } = useI18n()
const { getModuleRoute } = useModules()
const listRef = ref(null)
const searchBarRef = ref(null)
const isDragging = ref(false)
const searchCriterias = ref(usePersistedSearch(constants.BASELINE))

const tableColumns = [
  {
    name: t('id'),
    key: 'name',
    minWidth: '100px',
    width: '100px',
  },
  { name: t('name'), key: 'displayName' },
  {
    name: tc('asset_type'),
    key: 'assetTypeId',
    minWidth: '150px',
    width: '150px',
  },
  {
    name: t('status'),
    key: 'status',
    minWidth: '150px',
    width: '150px',
  },
  { name: t('created_date'), key: 'createdAt' },
  { name: t('last_updated_date'), key: 'updatedAt' },
  {
    name: tc('action', 2),
    key: 'actions',
    width: '175px',
  },
]

const applyCriteria = (searchCriteria, refreshList) => {
  searchCriterias.value = searchCriteria
  refreshList()
}

const getManageBaseline = (limit, offset, sortedColumn) => {
  const criterias = CloneDeep(searchCriterias.value)
  return getManageBaselineApi({}, criterias, limit, offset, sortedColumn)
}

const createManageBaseline = (data) => {
  return createManageBaselineApi(data)
}

const deleteManageBaseline = ({ id }) => {
  return deleteManageBaselineApi({ id }).then((data) => {
    listRef.value.refreshCurrentPage()
    return data
  })
}

const updateManageBaseline = (data) => {
  return updateManageBaselineApi(data)
}

const bulkUpdateBaseline = (items) => {
  return bulkUpdateBaselineApi(items)
}
</script>
