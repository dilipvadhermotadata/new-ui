<template>
  <FlotoFixedView>
    <div class="flex-1 overflow-hidden">
      <DetailView
        :use-transition="true"
        :module-name="$route.params.configType"
        :resource-id="$route.params.id"
        is-page
        @delete="handleDeploymentDeleted"
      />
    </div>
  </FlotoFixedView>
</template>

<script setup>
import { useRouter } from 'vue-router'
import DetailView from '@/modules/remote-deployment/components/detail.vue'

// Component name
defineOptions({
  name: 'RemoteDeploymentView',
})

// Composables
const router = useRouter()

// Methods
// Prev/next navigation and the next-page/previous-page shortcuts live in
// detail-header-v2.vue — a second listener here would double-fire them.
const handleDeploymentDeleted = () => {
  return router.back()
}
</script>
