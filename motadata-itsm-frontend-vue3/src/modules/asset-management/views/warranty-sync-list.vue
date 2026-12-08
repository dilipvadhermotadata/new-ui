<template>
  <AdminPage :remove-scroll="true">
    <FlotoCrudContainer
      ref="listRef"
      as-table
      prepend-new-item
      :fetch-fn="getWarrantySync"
      :delete-fn="deleteWarrantySync"
      :create-fn="createWarrantySync"
      :update-fn="updateToggleWarrantySync"
      :columns="tableColumns"
    >
      <template #add-controls="{ refreshList }">
        <MRow :gutter="0" class="my-4">
          <MCol :size="6">
            <MInput
              id="search-box"
              v-model="searchTerm"
              class="search-box mb-2"
              :placeholder="t('search')"
              @enterKey="refreshList"
            >
              <template #prefix>
                <MIcon name="search" />
              </template>
            </MInput>
          </MCol>
          <MCol :size="6" class="!flex justify-end">
            <FlotoLink
              id="create-approval-workflow-btn"
              as-button
              :to="modulesStore.getModuleRoute('asset-management', 'warranty-sync-create')"
            >
              {{ t('create_warranty_sync') }}
            </FlotoLink>
          </MCol>
        </MRow>
      </template>
      <template #name="{ item }">
        <td class="text-ellipsis">
          <FlotoLink
            :to="
              modulesStore.getModuleRoute('asset-management', 'warranty-sync-edit', {
                params: { id: item.id },
              })
            "
            class="mr-2"
          >
            {{ item.name }}
          </FlotoLink>
        </td>
      </template>
      <template #description="{ item }">
        <td class="text-ellipsis">
          {{ item.description }}
        </td>
      </template>
      <template #enabled="{ item, update }">
        <td align="center">
          <MSwitch
            :checked="item.enabled"
            size="small"
            class="mr-2"
            @change="update({ ...item, disabled: !$event })"
          />
        </td>
      </template>
      <template #actions="{ item, remove, refreshList }">
        <td>
          <span class="inline-flex items-center">
            <WarrantySyncHistoryDrawer :resource-id="item.id" />
            <WarrantySyncScheduleDrawer
              :item="item"
              :update-fn="updateWarrantySync"
              @refresh="refreshList"
            />
            <FlotoLink
              :to="
                modulesStore.getModuleRoute('asset-management', 'warranty-sync-create', {
                  state: { cloningId: item.id },
                })
              "
            >
              <MTooltip>
                <template #trigger>
                  <MButton variant="transparent" class="small-icon-button">
                    <MIcon name="copy" />
                  </MButton>
                </template>
                {{ t('duplicate') }}
              </MTooltip>
            </FlotoLink>
            <FlotoLink
              :to="
                modulesStore.getModuleRoute('asset-management', 'warranty-sync-edit', {
                  params: { id: item.id },
                })
              "
            >
              <MTooltip>
                <template #trigger>
                  <MButton variant="transparent" class="small-icon-button">
                    <MIcon name="pencil" />
                  </MButton>
                </template>
                {{ t('edit') }}
              </MTooltip>
            </FlotoLink>
            <FlotoDeleteBtn
              only-icon
              size="lg"
              :message="t('confirm_delete_item', { item: tc('warranty_sync') })"
              @confirm="remove"
            />
          </span>
        </td>
      </template>
    </FlotoCrudContainer>
  </AdminPage>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import constants from '@/constants'
import { useLicenseStore } from '@/state/license/licenseStore'
import { useModulesStore } from '@/state/modulesStore'
import {
  getWarrantySyncSearchApi,
  toggleEnableApi,
  deleteWarrantySyncApi,
  updateWarrantySyncApi,
} from '../api/warranty-sync-api'
import WarrantySyncHistoryDrawer from '../components/warranty-sync/history-drawer.vue'
import WarrantySyncScheduleDrawer from '../components/warranty-sync/schedule-drawer.vue'

defineOptions({
  name: 'WarrantySyncList',
})

const { t, tc } = useI18n()
const licenseStore = useLicenseStore()
const modulesStore = useModulesStore()
const listRef = ref(null)
const searchTerm = ref('')

const hasAssetModule = computed(() => {
  return licenseStore.availableModules.indexOf(constants.ASSET) >= 0
})

const hasCmdbModule = computed(() => {
  return licenseStore.availableModules.indexOf(constants.CMDB) >= 0
})

const tableColumns = computed(() => [
  { name: t('name'), key: 'name' },
  { name: t('description'), key: 'description' },
  { name: t('enabled'), key: 'enabled', width: '80px' },
  {
    name: tc('action', 2),
    key: 'actions',
    width: '175px',
  },
])

const getWarrantySync = (limit, offset) => {
  const filters = {}
  const applicableModules = [
    ...(hasAssetModule.value ? [constants.ASSET_HARDWARE] : []),
    ...(hasCmdbModule.value ? [constants.CMDB] : []),
  ]
  if (searchTerm.value) {
    filters.name = searchTerm.value
  }
  return getWarrantySyncSearchApi({ ...filters, applicableModules }, limit, offset)
}

const updateToggleWarrantySync = (data) => {
  return toggleEnableApi(data.id, {
    disabled: data.disabled,
  })
}

const updateWarrantySync = (data) => {
  return updateWarrantySyncApi(data)
}

const deleteWarrantySync = ({ id }) => {
  return deleteWarrantySyncApi({ id }).then((data) => {
    listRef.value?.refreshCurrentPage()
    return data
  })
}
</script>
