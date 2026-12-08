<template>
  <div class="flex flex-col flex-1 min-w-0 h-full">
    <div class="box-header flex justify-between items-center min-w-0">
      <div class="box-title flex pb-1">
        {{ tc(moduleName === Constants.CMDB ? 'my_ci' : 'my_assets') }}
        <div class="total-count">
          {{ total }}
        </div>
      </div>
      <div class="box-action">
        <FlotoLink
          :to="
            moduleName === Constants.CMDB
              ? moduleStore.getModuleRoute('support-portal', 'my-ci', {
                  params: { assetType: Constants.CMDB },
                })
              : moduleStore.getModuleRoute('support-portal', 'my-assets', {
                  params: { assetType: Constants.ASSET },
                })
          "
        >
          <MIcon name="view-more" size="lg" class="text-light" />
        </FlotoLink>
      </div>
    </div>
    <MDivider class="!mt-1 !mb-3 !lightest" />
    <div v-if="!myAssets.length" class="flex flex-1 items-center jutify-center">
      <FlotoNoData size="small" />
    </div>
    <MRow v-else :gutter="8">
      <MyAssetItem
        v-for="asset in myAssets"
        :key="asset.id"
        :card-width="cardWidth"
        :module-name="moduleName"
        :item="asset"
      />
    </MRow>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { getMyAssetApi } from '@modules/asset/asset-api'
import { transformAssetForList } from '@data/asset'
import { useI18n } from '@/composables/useI18n'
import { useCurrentModule } from '@/composables/useCurrentModule'
import Constants from '@constants'
import MyAssetItem from './my-asset-item.vue'
import { useModulesStore } from '@/state/modulesStore'

defineOptions({
  name: 'MyAssets',
})

// Props
const props = defineProps({
  moduleName: {
    type: String,
    default: 'asset',
  },
})

// Composables
const { tc } = useI18n()
const currentModule = useCurrentModule()
// Reactive data
const myAssets = ref([])
const total = ref(0)
const cardWidth = ref('33%')
const moduleStore = useModulesStore()

// Methods
const getMyAssets = () => {
  getMyAssetApi(props.moduleName, { size: 3, offset: 0 }).then((data) => {
    const assets = (data.objectList || []).slice(0, 4).map(
      (i) => transformAssetForList({ ...i, relationId: 'fake_id' }) // add fake relation id for combined ids
    )
    myAssets.value = assets
    cardWidth.value = `${Math.round(100 / assets.length)}%`
    total.value = data.totalCount
  })
}

// Lifecycle
onMounted(() => {
  getMyAssets()
})
</script>

<style lang="less" scoped>
.box-header {
  & .box-title {
    font-size: 0.898rem;
    font-weight: 500;
    color: var(--primary-alt);
  }

  & .total-count {
    margin: 0 0.418rem;
    font-size: 0.7rem;
    color: var(--primary-alt);
    background-color: var(--primary-faded-bg);
    border-radius: 0.25rem;
    display: flex;
    align-items: center;
    padding-left: 0.5rem;
    padding-right: 0.5rem;
  }

  & .box-action {
    color: var(--primary);
  }
}
</style>
