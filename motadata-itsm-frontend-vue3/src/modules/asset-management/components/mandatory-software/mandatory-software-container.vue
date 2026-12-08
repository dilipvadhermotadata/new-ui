<template>
  <div class="flex flex-col min-w-0 h-full">
    <MAffix>
      <div class="relation-header">
        <div class="m-align-button">
          <ExcludedComputerDrawer />
          <AddMandatorySoftwareDrawer @done="refreshList" />
        </div>
      </div>
    </MAffix>
    <div class="flex flex-col flex-1 min-w-0 w-full h-full overflow-auto">
      <AssetSelectionList
        ref="excludedListRef"
        class="mt-3 !h-full"
        :module-name="Constants.ASSET_SOFTWARE"
        :fetch-fn="getMandatoryAssets"
        :update-fn="updateIgnoreVersion"
        :searchable="false"
        scrollable
        has-actions
        show-ignore-version
      >
        <template #action="{ item, stickAction, unstickAction }">
          <FlotoDeleteBtn
            only-icon
            size="lg"
            :message="
              t('confirm_remove_item', {
                item: tc(Constants.ASSET_SOFTWARE),
              })
            "
            @trigger="stickAction"
            @cancel="unstickAction"
            @confirm="handleRemove(item)"
          />
        </template>
      </AssetSelectionList>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
import AddMandatorySoftwareDrawer from './add-mandatory-software-drawer.vue'
import AssetSelectionList from '@/components/item-selection-list/asset-list.vue'
import ExcludedComputerDrawer from './excluded-computer-drawer.vue'
import { getMandatoryAssetsApi } from '../../api/mandatory-software-api'
import { bulkUpdateApi, updateApi } from '@/modules/asset/asset-api'
import { transformSearchCriteriaForServer } from '@data/search'
import { getAssetTypeRestFromModule } from '@/modules/asset/helpers/asset-type'

defineOptions({ name: 'MandatorySoftwareContainer' })

const { t, tc } = useI18n()
const excludedListRef = ref(null)

function refreshList() {
  excludedListRef.value.refresh()
}

function updateIgnoreVersion(item) {
  return updateApi(
    Constants.ASSET_SOFTWARE,
    {
      id: item.id,
      type: getAssetTypeRestFromModule[Constants.ASSET_SOFTWARE],
      ignoreVersion: !item.ignoreVersion,
    },
    'mandatory_software'
  )
}

function getMandatoryAssets(_, criterias, limit, offset) {
  const q = transformSearchCriteriaForServer(Constants.ASSET_SOFTWARE, {
    operator: { value: 'equal' },
    paramName: 'isMandatory',
    value: true,
    valueType: 'boolean',
    paramType: 'db',
  })
  criterias.quals.push(q)
  return getMandatoryAssetsApi(Constants.ASSET_SOFTWARE, criterias, limit, offset)
}

function handleRemove(item) {
  return updateApi(
    Constants.ASSET_SOFTWARE,
    {
      id: item.id,
      type: getAssetTypeRestFromModule[Constants.ASSET_SOFTWARE],
      isMandatory: false,
    },
    'mandatory_software',
    'delete'
  ).then(() => {
    refreshList()
  })
}
</script>
