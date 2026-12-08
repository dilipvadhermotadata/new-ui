<template>
  <FlotoFixedView>
    <div class="flex-1 overflow-hidden">
      <DetailView
        :use-transition="true"
        :module-name="moduleName"
        :resource-id="$route.params.id"
        :sidebar-width="{ size: 2 }"
        :detail-width="{ size: 10 }"
        :source-view="sourceView"
        @delete="handleassetDeleted"
      />
    </div>
  </FlotoFixedView>
</template>

<script setup>
import { useRouter } from 'vue-router'
import DetailView from '../components/detail.vue'
import Constants from '@constants'

defineOptions({ name: 'PatchView' })

defineProps({
  sourceView: { type: String, default: 'patch' },
})

// Composables
const router = useRouter()

// State
const moduleName = Constants.PATCH

// Methods
const handleassetDeleted = () => {
  return router.back()
}
</script>
