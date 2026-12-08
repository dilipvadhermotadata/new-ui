<template>
  <a @click="triggerDrawer">
    <MButton variant="default" class="mr-2">
      {{ t('computer_exclusion') }}
    </MButton>
    <FlotoDrawer width="65%" :open="isDrawerOpen" class="flex" @hide="handleHide">
      <template #title>
        {{ t('excluded_computers') }}
      </template>
      <template #trigger>
        <span />
      </template>
      <MRow>
        <MCol class="text-right">
          <MButton variant="default" class="mr-2" @click="isAddDrawerOpen = true">
            {{ t('add_to_exclusion_list') }}
          </MButton>
        </MCol>
      </MRow>
      <MRow v-if="bulkUpdateErrors?.length">
        <MCol>
          <MAlert type="error" banner :show-icon="false" class="bulk-update-alert">
            <span class="ml-2 text-secondary-red">
              {{
                t('bulk_update_error', {
                  resource: tc(constants.ASSET_HARDWARE, bulkUpdateErrors.length),
                })
              }}
            </span>
            <BulkUpdateErrorDrawer
              :module-name="constants.ASSET_HARDWARE"
              :errors="bulkUpdateErrors"
            >
              <b
                class="text-underline ml-2 text-secondary-red inline-flex items-center whitespace-nowrap"
                style="text-decoration: underline"
              >
                <span>{{ t('view_error_details') }}</span>
                <MIcon name="chevron-right" class="ml-1" />
              </b>
            </BulkUpdateErrorDrawer>
            <template #close-btn>
              <div class="flex items-center">
                <MIcon name="times" @click="bulkUpdateErrors = null" />
              </div>
            </template>
          </MAlert>
        </MCol>
      </MRow>
      <!-- excluded list -->
      <AssetSelectionList
        ref="excludedListRef"
        class="mt-3"
        :module-name="constants.ASSET_HARDWARE"
        :fetch-fn="fetchExcludedHardwareAssetFn"
        :searchable="false"
        scrollable
        has-actions
      >
        <template #action="{ item, stickAction, unstickAction }">
          <FlotoDeleteBtn
            only-icon
            size="lg"
            :message="
              t('confirm_remove_item', {
                item: tc(constants.ASSET_HARDWARE),
              })
            "
            @trigger="stickAction"
            @cancel="unstickAction"
            @confirm="handleRemove(item)"
          />
        </template>
      </AssetSelectionList>
      <template #actions="{ hide }">
        <MButton id="done-btn" variant="default" @click="hide">
          {{ t('done') }}
        </MButton>
      </template>
    </FlotoDrawer>
    <!-- add to excluded computer list drawer -->
    <FlotoDrawer width="55%" :open="isAddDrawerOpen" class="flex" @hide="handleAddDrawerHide">
      <template #title>
        {{ t('add_to_exclusion_list') }}
      </template>
      <template #trigger>
        <span />
      </template>
      <AssetSelectionList
        :module-name="constants.ASSET_HARDWARE"
        searchable
        selectable
        hide-search-selector
        :has-actions="false"
        :fetch-fn="fetchNotExcludedHardwareAssetFn"
        @selection-change="selectionChange"
      />
      <template #actions="{ hide }">
        <MButton
          id="add-btn"
          :disabled="!selectedItems.length"
          variant="primary"
          @click="handleAddAction"
        >
          {{ t('add') }}
        </MButton>
        <MButton id="cancel-btn" variant="default" @click="hide">
          {{ t('cancel') }}
        </MButton>
      </template>
    </FlotoDrawer>
  </a>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { getAssetTypeRestFromModule } from '@/modules/asset/helpers/asset-type'
import { transformSearchCriteriaForServer } from '@data/search'
import { searchAssetsApi, searchComputerAssetsApi, bulkUpdateApi } from '@/modules/asset/asset-api'
import AssetSelectionList from '@/components/item-selection-list/asset-list.vue'
import BulkUpdateErrorDrawer from '@/modules/asset/components/bulk-update-error-drawer.vue'
import { errorToast } from '@motadata/ui'
import constants from '@/constants'

defineOptions({ name: 'ExcludedComputerDrawer' })

const { t, tc } = useI18n()

const bulkUpdateErrors = ref(null)
const isDrawerOpen = ref(false)
const isAddDrawerOpen = ref(false)
const selectedItems = ref([])
const excludedListRef = ref(null)

function triggerDrawer() {
  setTimeout(() => {
    isDrawerOpen.value = true
  }, 200)
}

function handleHide() {
  setTimeout(() => {
    isDrawerOpen.value = false
  }, 400)
}

function handleAddDrawerHide() {
  setTimeout(() => {
    isAddDrawerOpen.value = false
    selectedItems.value = []
  }, 400)
}

function fetchExcludedHardwareAssetFn(_, criterias, limit, offset) {
  const q = transformSearchCriteriaForServer(constants.ASSET_HARDWARE, {
    operator: { value: 'equal' },
    paramName: 'excludeSWMandatoryScan',
    value: true,
    valueType: 'boolean',
    paramType: 'db',
  })
  criterias.quals.push(q)
  return searchAssetsApi(constants.ASSET_HARDWARE, criterias, limit, offset)
}

function fetchNotExcludedHardwareAssetFn(_, criterias, limit, offset) {
  const q = transformSearchCriteriaForServer(constants.ASSET_HARDWARE, {
    operator: { value: 'equal' },
    paramName: 'excludeSWMandatoryScan',
    value: false,
    valueType: 'boolean',
    paramType: 'db',
  })
  criterias.quals.push(q)
  return searchComputerAssetsApi(constants.ASSET_HARDWARE, criterias, limit, offset)
}

function handleRemove(item) {
  return bulkUpdateApi(constants.ASSET_HARDWARE, [item.id], {
    type: getAssetTypeRestFromModule[constants.ASSET_HARDWARE],
    excludeSWMandatoryScan: false,
  }).then((response) => {
    handleFailedResponse(response.failed || [])
    refreshExcludedList()
  })
}

function selectionChange(items) {
  selectedItems.value = items
}

function handleAddAction() {
  const selectedItemIds = selectedItems.value.map((i) => i.id)
  return bulkUpdateApi(constants.ASSET_HARDWARE, selectedItemIds, {
    type: getAssetTypeRestFromModule[constants.ASSET_HARDWARE],
    excludeSWMandatoryScan: true,
  }).then((response) => {
    // Toast only on real failures; the banner handler always runs so success clears it.
    if (response.failed?.length) {
      errorToast(response.failed[0].message)
    }
    handleFailedResponse(response.failed || [])
    isAddDrawerOpen.value = false
    refreshExcludedList()
  })
}

function refreshExcludedList() {
  excludedListRef.value.refresh()
}

function handleFailedResponse(failed) {
  const items = failed
    .map((f) => {
      const i = selectedItems.value.find((x) => x.id === f.id)
      if (i) {
        return {
          ...f,
          subject: i.displayName,
          name: i.name,
        }
      }
      return undefined
    })
    .filter(Boolean)
  bulkUpdateErrors.value = items
}
</script>
