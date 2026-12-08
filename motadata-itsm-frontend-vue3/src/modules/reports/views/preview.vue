<template>
  <FlotoFixedView>
    <div class="flex-1 overflow-hidden">
      <DetailView
        use-transition
        :module-name="route.params.moduleName"
        :resource-id="route.params.id"
        @delete="handleReportDeleted"
      />
    </div>
  </FlotoFixedView>
</template>

<script setup>
import { useRoute, useRouter } from 'vue-router'
import DetailView from '../components/detail.vue'

defineOptions({ name: 'ReportPreview' })

const route = useRoute()
const router = useRouter()

function handleReportDeleted() {
  router.replace({
    path: '/reports',
    query: { selectedModule: route.params.moduleName },
  })
}
</script>
