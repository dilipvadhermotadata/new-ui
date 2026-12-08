<template>
  <FlotoDrawer :open="show" width="65%" @hide="hideDrawer">
    <template v-slot:title>
      {{ __tc('reconcile_asset', { asset: asset.name }) }} :
      {{ asset.displayName }}
    </template>
    <AssetSelectionList
      hide-search-selector
      selectable
      :exclude-items-by-id="[asset.id]"
      :module-name="moduleName"
      searchable
      :max-allowed-selection="1"
      :fetch-fn="fetchPurchaseOriginAssets"
      @selection-change="setSelectedItems"
    />
    <template v-slot:actions="{ hide }">
      <MButton
        :disabled="selectedItems.length === 0"
        outline
        class="mr-2"
        :loading="processing"
        @click="handleReconcile"
      >
        {{ __tc('reconcile') }}
      </MButton>
      <MButton variant="default" @click="hide">
        {{ t('cancel') }}
      </MButton>
    </template>
  </FlotoDrawer>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import CloneDeep from 'lodash/cloneDeep'
import AssetSelectionList from '@components/item-selection-list/asset-list.vue'
import { searchAssetsApi, reconcileAssetApi } from '@modules/asset/asset-api'
import { transformSearchCriteriaForServer } from '@data/search'

defineOptions({ name: 'ReconcileDrawer' })

const props = defineProps({
  asset: { type: Object, required: true },
  moduleName: { type: String, required: true },
  show: { type: Boolean, default: false },
})

const emit = defineEmits(['trigger', 'refresh', 'update:show'])

const showDrawer = ref(false)
const processing = ref(false)
const selectedItems = ref([])

const { t, __tc } = useI18n()

function triggerAction() {
  emit('trigger')
  // show modal after dropdown is hide
  setTimeout(() => {
    showDrawer.value = true
  }, 400)
}

function setSelectedItems(items) {
  selectedItems.value = items
}

function fetchPurchaseOriginAssets(_, searchCriteria, limit, offset) {
  const criterias = CloneDeep(searchCriteria)
  const q = transformSearchCriteriaForServer(props.moduleName, {
    operator: { value: 'equal' },
    paramName: 'origin',
    value: 'purchase',
    valueType: 'enum',
  })
  criterias.quals.push(q)
  return searchAssetsApi(props.moduleName, criterias, limit, offset)
}

function handleReconcile() {
  if (processing.value) {
    return
  }
  processing.value = true
  const selectedItemIds = selectedItems.value.map((i) => i.id)
  return reconcileAssetApi(props.moduleName, [...selectedItemIds, props.asset.id])
    .then(() => {
      emit('refresh')
      processing.value = false
      hideDrawer()
    })
    .catch(() => {
      processing.value = false
    })
}

function hideDrawer() {
  emit('update:show', false)
  selectedItems.value = []
  showDrawer.value = false
}
</script>
