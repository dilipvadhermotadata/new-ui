<template>
  <FlotoFixedView>
    <div class="flex-1 overflow-hidden">
      <DetailView
        :use-transition="true"
        :module-name="route.params.assetType"
        :resource-id="route.params.id"
        @delete="handleAssetDeleted"
      />
    </div>
  </FlotoFixedView>
</template>

<script setup>
import { useRoute, useRouter } from 'vue-router'
import { useModulesStore } from '@/state/modulesStore'
import DetailView from '../components/detail.vue'

defineOptions({
  name: 'AssetView',
})

// Prev/next navigation (buttons and the keyboard shortcut) lives in the shared
// DetailHeaderV2 the asset detail renders; a second copy here double-fired it.
const route = useRoute()
const router = useRouter()
const modulesStore = useModulesStore()

const handleAssetDeleted = () => {
  router.push(
    modulesStore.getModuleRoute('asset', undefined, {
      params: { assetType: route.params.assetType },
    })
  )
}
</script>
