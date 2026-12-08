<template>
  <div class="flex flex-1 flex-col h-full">
    <FlotoPageHeader class="px-4">
      <template #title>
        <div class="mx-2 ml-2">
          {{ tc('my_assets') }}
        </div>
      </template>
      <template #after-title>
        <MTooltip>
          <template #trigger>
            <MButton
              class="mx-1"
              variant="neutral-lighter"
              shape="circle"
              :shadow="false"
              :aria-label="t('refresh')"
              @click="refreshList"
            >
              <MIcon name="sync" size="md" />
            </MButton>
          </template>
          {{ t('refresh') }}
        </MTooltip>
      </template>
    </FlotoPageHeader>
    <FlotoLoadError v-if="error" :authorization-error="error">
      <MButton @click="reset">
        {{ t('reload') }}
      </MButton>
    </FlotoLoadError>
    <AssetSelectionList
      v-else
      ref="list"
      client-side-pagination
      skip-init
      :module-name="moduleNameValue"
      :fetch-fn="fetchAssetFn"
      :searchable="false"
      show-no-data
      show-barcode-and-qrcode
      scrollable
      :hidden-columns="['assignedUserIds']"
      :has-actions="false"
      :linkable="false"
    />
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import AssetSelectionList from '@components/item-selection-list/asset-list.vue'
import { getMyAssetApi } from '@modules/asset/asset-api'
import { transformAssetForList } from '@data/asset'
import { useSupportPortalConfigComputed } from '@state/support-portal-config/helpers'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
defineOptions({
  name: 'UserAssets',
})

// Props
const props = defineProps({
  moduleName: {
    type: String,
    default: undefined,
  },
})

// Router and composables
const router = useRouter()
const { t, tc } = useI18n()
const { allowReqToAccessMyAsset } = useSupportPortalConfigComputed()

// Reactive data
const error = ref(undefined)
const list = ref(null)

// Computed properties
const moduleNameValue = computed(() => {
  return props.moduleName || Constants.ASSET
})

// Methods
const fetchAssetFn = (pageSize, offset) => {
  return getMyAssetApi(moduleNameValue.value)
    .then((data) => {
      return (data.objectList || []).map(
        (i) => transformAssetForList({ ...i, relationId: 'fake_id' }) // add fake relation id for combined ids
      )
      // return {
      //   items: (data.objectList || []).map(
      //     (i) => transformAssetForList({ ...i, relationId: 'fake_id' }) // add fake relation id for combined ids
      //   ),
      //   total: data.totalCount,
      // }
    })
    .catch((e) => {
      error.value = e.response
    })
}

const refreshList = () => {
  list.value?.refresh()
}

const reset = () => {
  error.value = undefined
  refreshList()
}

// Lifecycle
onMounted(() => {
  if (!allowReqToAccessMyAsset.value) {
    router.replace({ name: '404' })
  }
})
</script>
