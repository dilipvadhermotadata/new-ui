<template>
  <a @click="triggerDrawer">
    <MButton variant="primary" class="mr-2">
      {{ t('add_mandatory_software') }}
    </MButton>
    <FlotoDrawer width="65%" :open="isDrawerOpen" class="flex" @hide="handleHide">
      <template #title>
        {{ t('add_mandatory_software') }}
      </template>
      <template #trigger>
        <span />
      </template>
      <AssetSelectionList
        :module-name="constants.ASSET_SOFTWARE"
        searchable
        selectable
        :has-actions="false"
        :fetch-fn="fetchNonMandatorySoftwareAssets"
        @selection-change="selectionChange"
      />
      <template #actions>
        <MButton
          id="done-btn"
          variant="primary"
          :disabled="!selectedItems.length"
          @click="updateTicketFn"
        >
          {{ t('done') }}
        </MButton>
      </template>
    </FlotoDrawer>
  </a>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import constants from '@/constants'
import { searchAssetsApi, bulkUpdateApi } from '@/modules/asset/asset-api'
import { getAssetTypeRestFromModule } from '@/modules/asset/helpers/asset-type'
import { transformSearchCriteriaForServer } from '@data/search'
import AssetSelectionList from '@/components/item-selection-list/asset-list.vue'
import { errorToast } from '@motadata/ui'

defineOptions({ name: 'AddMandatorySoftwareDrawer' })

const emit = defineEmits(['done'])

const { t } = useI18n()

const isDrawerOpen = ref(false)
const selectedItems = ref([])

function triggerDrawer() {
  setTimeout(() => {
    isDrawerOpen.value = true
  }, 200)
}

function handleHide() {
  setTimeout(() => {
    isDrawerOpen.value = false
    selectedItems.value = []
  }, 400)
}

function updateTicketFn() {
  const selectedItemIds = selectedItems.value.map((i) => i.id)
  return bulkUpdateApi(
    constants.ASSET_SOFTWARE,
    selectedItemIds,
    {
      type: getAssetTypeRestFromModule[constants.ASSET_SOFTWARE],
      isMandatory: true,
      ignoreVersion: true,
    },
    'mandatory_software',
    'add'
  )
    .then((response) => {
      emit('done')
      if (response.failed.length) {
        errorToast(response.failed[0].message)
      }
    })
    .finally(() => {
      isDrawerOpen.value = false
    })
}

function fetchNonMandatorySoftwareAssets(_, criterias, limit, offset) {
  const q = transformSearchCriteriaForServer(constants.ASSET_SOFTWARE, {
    operator: { value: 'equal' },
    paramName: 'isMandatory',
    value: false,
    valueType: 'boolean',
    paramType: 'db',
  })
  criterias.quals.push(q)
  return searchAssetsApi(constants.ASSET_SOFTWARE, criterias, limit, offset)
}

function selectionChange(items) {
  selectedItems.value = items
}
</script>
