<template>
  <FlotoContentLoader :loading="loading" class="mx-4">
    <MRow class="border-b border-t-0 border-l-0 border-r-0 border-solid border-neutral-lighter p-1">
      <MCol :size="6">
        <div class="font-semibold">
          {{ tc('unique_identifier') }}
        </div>
      </MCol>
      <MCol :size="6">
        <div class="font-semibold">
          {{ tc('action') }}
        </div>
      </MCol>
    </MRow>
    <FlotoFormItem
      v-model="uniqueIdentifiers"
      :validation-label="`${tc('unique_identifier')}`"
      rules="required"
    >
      <MultipleFormItem
        v-model="uniqueIdentifiers"
        sortable
        :sortable-props="{ handle: '.drag-handle' }"
        :add-btn-text="t('add_unique_identifier')"
        @order-change="handleBulkUpdate"
      >
        <template v-slot="{ item, remove, add, isLastItem, isFirstItem, update }">
          <AssetCiUniqueIdetifierRow
            type="identifier"
            :item="item"
            :supported-options="supportedOptions"
            :update="update"
            :remove="remove"
            :submit-fn="handleSubmit"
            :delete-fn="handleDelete"
            :add="add"
          />
        </template>
      </MultipleFormItem>
    </FlotoFormItem>
  </FlotoContentLoader>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useI18n } from '@/composables/useI18n'
import MultipleFormItem from '@/components/multiple-form-item.vue'
import AssetCiUniqueIdetifierRow from './asset-ci-unique-identifier-row.vue'
import {
  getAssetCiUniqeIdentifiersApi,
  createAssetCiUniqeIdentifierApi,
  updateAssetCiUniqeIdentifierApi,
  removeAssetCiUniqeIdentifireApi,
  getUniqeIdentifierSupportDataApi,
  bulkUpdateUniqueIdentifierApi,
} from '../../api/asset-ci-unique-idetifier-api'

defineOptions({ name: 'AssetCiUniqueIdentifire' })

const { t, tc } = useI18n()

const props = defineProps({
  moduleName: { type: String, required: true },
  resourceId: { type: Number, required: true },
})

const uniqueIdentifiers = ref([])
const supportedOptions = ref([])
const loading = ref(false)

function getSupportedData() {
  getUniqeIdentifierSupportDataApi().then((data) => {
    supportedOptions.value = data.map((o) => ({
      key: o.propKey,
      text: o.displayName,
    }))
    loading.value = false
  })
}

function getAssetCiUniqueIdentifiers() {
  return getAssetCiUniqeIdentifiersApi(props.moduleName, props.resourceId).then((data) => {
    uniqueIdentifiers.value = data.items
  })
}

function handleSubmit(data) {
  if (data.id) {
    return updateAssetCiUniqeIdentifierApi(data)
  }
  return createAssetCiUniqeIdentifierApi(props.moduleName, props.resourceId, data).then(() => {
    getAssetCiUniqueIdentifiers()
  })
}

function handleBulkUpdate(items) {
  return bulkUpdateUniqueIdentifierApi(items)
}

function handleDelete(data) {
  return removeAssetCiUniqeIdentifireApi(data)
}

onMounted(() => {
  getSupportedData()
  getAssetCiUniqueIdentifiers()
})
</script>
