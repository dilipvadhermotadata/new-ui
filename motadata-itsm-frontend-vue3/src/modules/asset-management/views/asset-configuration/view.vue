<template>
  <FlotoFixedView>
    <div class="flex-1 overflow-hidden">
      <Detail
        :use-transition="true"
        :module-name="route.params.configType"
        :resource-id="route.params.id"
        default-sidebar-visible
        :sidebar-width="{ size: 2 }"
        :detail-width="{ size: 10 }"
        @delete="handleDeleteAssetConfiguration"
      />
    </div>
  </FlotoFixedView>
</template>

<script setup>
import { useRoute, useRouter } from 'vue-router'
import Detail from './detail.vue'

defineOptions({ name: 'AssetConfigurationView' })

const route = useRoute()
const router = useRouter()

const handleDeleteAssetConfiguration = () => {
  return router.back()
}
</script>
