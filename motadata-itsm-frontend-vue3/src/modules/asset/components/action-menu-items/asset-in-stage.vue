<template>
  <FlotoDrawer :open="show" width="65%" @hide="hideDrawer">
    <template v-slot:title>
      {{ titleName }}
    </template>
    <AssetSelectionList
      selectable
      :linkable="false"
      :fetch-fn="fetchAssetFn"
      :module-name="moduleName"
      :hidden-columns="hiddenColumns"
      searchable
      @selection-change="setSelectedItems"
    />
    <template v-slot:actions="{ hide }">
      <MButton
        id="delete-btn"
        :disabled="selectedItems.length === 0"
        outline
        class="mr-2"
        :loading="processingDelete"
        @click="handleDelete"
      >
        {{ tc('delete') }}
      </MButton>
      <MButton
        id="addto-cmdb-btn"
        :disabled="selectedItems.length === 0"
        outline
        class="mr-2"
        :loading="processingCMDB"
        @click="handleAddToCmdb"
      >
        {{ tc('add_to') }}
        {{ moduleName === Constants.CMDB ? tc('cmdb') : tc('asset') }}
      </MButton>
      <MButton id="cancel-btn" variant="default" @click="hide">
        {{ t('cancel') }}
      </MButton>
    </template>
  </FlotoDrawer>
</template>

<script setup>
import { ref, computed } from 'vue'
import AssetSelectionList from '@components/item-selection-list/asset-list.vue'
import { transformSearchCriteriaForServer } from '@data/search'
import { searchAssetsApi, bulkUpdateApi, bulkPermanentDeleteApi } from '@modules/asset/asset-api'
import { getAssetTypeRestFromModule } from '@modules/asset/helpers/asset-type'
import { useI18n } from '@/composables/useI18n'
import Constants from '@/constants'

defineOptions({
  name: 'AssetInStage',
})

const props = defineProps({
  show: { type: Boolean, default: false },
  moduleName: { type: String, required: true },
  hiddenColumns: {
    type: Array,
    default() {
      return []
    },
  },
})

const emit = defineEmits(['update:show', 'bulk-update-error', 'refresh'])

const { t, tc } = useI18n()

const processingCMDB = ref(false)
const processingDelete = ref(false)
const selectedItems = ref([])

const titleName = computed(() => {
  return props.moduleName === Constants.CMDB ? tc('ci_in_stage') : tc('asset_in_stage')
})

const fetchAssetFn = (moduleName, criterias, limit, offset) => {
  const q = transformSearchCriteriaForServer(moduleName, {
    operator: { value: 'equal' },
    paramName: props.moduleName === Constants.CMDB ? 'ciInReview' : 'inReview',
    value: true,
    valueType: 'boolean',
  })
  criterias.quals.push(q)
  return searchAssetsApi(moduleName, criterias, limit, offset)
}

const setSelectedItems = (items) => {
  selectedItems.value = items
}

const handleDelete = () => {
  if (processingDelete.value) {
    return
  }
  processingDelete.value = true
  const selectedItemIds = selectedItems.value.map((i) => i.id)
  return bulkPermanentDeleteApi(props.moduleName, selectedItemIds).then((response) => {
    hideDrawer()
    emit('refresh')
    setTimeout(() => {
      processingDelete.value = false
    }, 400)
  })
}

const handleAddToCmdb = () => {
  if (processingCMDB.value) {
    return
  }
  processingCMDB.value = true
  const data = {
    type: getAssetTypeRestFromModule[props.moduleName],
    ...(props.moduleName === Constants.CMDB
      ? {
          ciInReview: false,
        }
      : {
          inReview: false,
        }),
  }
  const selectedItemIds = selectedItems.value.map((i) => i.id)
  return bulkUpdateApi(
    props.moduleName,
    selectedItemIds,
    data,
    props.moduleName === Constants.CMDB ? 'ci' : undefined
  )
    .then((response) => {
      if (response.failed.length) {
        emit('bulk-update-error', {
          items: selectedItems.value,
          failed: response.failed,
        })
      }
      hideDrawer()
      emit('refresh')
      setTimeout(() => {
        processingCMDB.value = false
      }, 400)
    })
    .catch(() => {
      setTimeout(() => {
        processingCMDB.value = false
      }, 400)
    })
}

const hideDrawer = () => {
  selectedItems.value = []
  emit('update:show', false)
}
</script>
