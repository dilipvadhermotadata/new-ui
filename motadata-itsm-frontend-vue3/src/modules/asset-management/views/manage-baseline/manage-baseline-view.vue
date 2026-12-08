<template>
  <FlotoFixedView>
    <div class="flex-1 overflow-hidden">
      <DetailView :resource-id="route.params.id" is-page @delete="handleDeleted" />
    </div>
  </FlotoFixedView>
</template>

<script setup>
import { useRoute, useRouter } from 'vue-router'
import DetailView from '../../components/manage-baseline/manage-baseline-detail.vue'

defineOptions({ name: 'ManageBaselineView' })

const route = useRoute()
const router = useRouter()

const handleDeleted = () => {
  return router.back()
}
</script>
