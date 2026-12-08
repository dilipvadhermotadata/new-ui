<template>
  <MRow class="px-4" :gutter="0">
    <MCol :size="12">
      <FlotoCrudContainer
        sortable
        as-table
        descending-sorting
        :scrollable="false"
        :bulk-update-fn="bulkUpdateSyncRule"
        :fetch-fn="getSyncRules"
        :delete-fn="deleteSyncRule"
        :update-fn="updateSyncRule"
        :columns="tableColumns"
        :per-page="1000"
        :show-no-data="true"
        @drag-start="isDragging = true"
        @drag-end="isDragging = false"
      >
        <template v-slot:add-controls="{ refreshList, create }">
          <MRow :gutter="0" class="my-2">
            <MCol :size="6">
              <MInput
                id="search-box"
                v-model="searchTerm"
                class="search-box"
                :placeholder="t('search')"
                @enterKey="refreshList"
              >
                <template v-slot:prefix>
                  <MIcon name="search" />
                </template>
              </MInput>
            </MCol>
            <MCol v-if="canCreate" :size="6" class="m-align-button">
              <FlotoLink
                id="create-sync-rule-btn"
                as-button
                :to="
                  modules.getModuleRoute('asset-management', 'create-sync-rule', {
                    query: {
                      ...route.query,
                      parentId: resourceId,
                      moduleName,
                    },
                  })
                "
              >
                {{ t('create_sync_rule') }}
              </FlotoLink>
            </MCol>
          </MRow>
        </template>
        <template v-slot:name="{ item, index }">
          <td class="resource-link">
            <FlotoLink
              :to="
                modules.getModuleRoute('asset-management', 'edit-sync-rule', {
                  params: {
                    id: item.id,
                  },
                  query: {
                    ...route.query,
                    parentId: resourceId,
                    moduleName,
                  },
                })
              "
            >
              {{ index + 1 }}. {{ item.name }}
            </FlotoLink>
          </td>
        </template>
        <template v-slot:enabled="{ item, update }">
          <td align="center">
            <MSwitch
              :checked="item.enabled"
              size="small"
              class="mr-2"
              @change="update({ ...item, disabled: !$event })"
            />
          </td>
        </template>
        <template v-slot:assetCiTypeId="{ item }">
          <td>
            <FlotoAssetTypePicker
              v-if="moduleName === Constants.CMDB"
              disabled
              :value="item.assetCiTypeId"
            />
            <FlotoCITypePicker
              v-if="moduleName === Constants.ASSET"
              disabled
              :value="item.assetCiTypeId"
            />
          </td>
        </template>
        <template v-slot:actions="{ item, remove }">
          <td>
            <a v-if="!filterType" href="javascript:;" class="cursor-move drag-handle mx-1">
              <MIcon name="arrows" />
            </a>
            <FlotoLink
              :to="
                modules.getModuleRoute('asset-management', 'create-sync-rule', {
                  query: { ...route.query, parentId: resourceId, moduleName, cloningId: item.id },
                })
              "
              class="mx-1"
            >
              <MTooltip>
                <template v-slot:trigger>
                  <MIcon name="copy" />
                </template>
                {{ t('duplicate') }}
              </MTooltip>
            </FlotoLink>
            <FlotoLink
              :to="
                modules.getModuleRoute('asset-management', 'edit-sync-rule', {
                  params: {
                    id: item.id,
                  },
                  query: {
                    ...route.query,
                    parentId: resourceId,
                    moduleName,
                  },
                })
              "
              class="mx-1"
            >
              <MTooltip>
                <template v-slot:trigger>
                  <MIcon name="pencil" />
                </template>
                {{ t('edit') }}
              </MTooltip>
            </FlotoLink>
            <FlotoDeleteBtn
              only-icon
              class="mx-1"
              :class="{ invisible: !item.canDelete }"
              :message="t('confirm_delete_item', { item: tc('sync_rule') })"
              @confirm="remove"
            />
          </td>
        </template>
        <template v-slot:form>
          <span />
        </template>
      </FlotoCrudContainer>
    </MCol>
  </MRow>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import Constants from '@/constants'
import { useModules } from '@/composables/useModules'
import { useLicenseComputed } from '@/state/license/helpers'
import {
  getSyncRulesApi,
  deleteSyncRuleApi,
  toggleEnableApi,
  bulkUpdateSyncRuleApi,
} from '../../api/sync-rule-api.js'

defineOptions({ name: 'SyncRuleList' })

const props = defineProps({
  moduleName: { type: String, required: true },
  resourceId: { type: Number, required: true },
  type: { type: String, required: true },
})

const route = useRoute()
const { t, tc } = useI18n()
const modules = useModules()
const { availableModules } = useLicenseComputed()

const filterType = ref(null)
const isDragging = ref(false)
const searchTerm = ref('')

const tableColumns = computed(() => {
  return [
    { name: `${t('name')}`, key: 'name' },
    { name: `${t('type')}`, key: 'assetCiTypeId' },
    { name: `${t('enabled')}`, key: 'enabled', width: '80px' },
    {
      name: `${tc('action', 2)}`,
      key: 'actions',
      width: '160px',
    },
  ]
})

const canCreate = computed(() => {
  return true
})

const getSyncRules = (limit, offset) => {
  return getSyncRulesApi(
    {
      moduleName: props.moduleName,
      name: searchTerm.value,
      parentId: props.resourceId,
    },
    limit,
    offset
  )
}

const deleteSyncRule = ({ id }) => {
  return deleteSyncRuleApi(id)
}

const updateSyncRule = (item) => {
  return toggleEnableApi(item.id, {
    disabled: item.disabled,
  })
}

const bulkUpdateSyncRule = (items) => {
  return bulkUpdateSyncRuleApi(props.moduleName, items)
}
</script>
