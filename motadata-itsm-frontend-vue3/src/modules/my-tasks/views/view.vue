<template>
  <FlotoFixedView>
    <div class="flex-1 overflow-hidden">
      <DetailView
        :use-transition="true"
        :module-name="constants.TASK"
        :resource-id="route.params.id"
        is-page
        :sidebar-width="{ size: 2 }"
        :detail-width="{ size: 10 }"
        @delete="handleTicketDeleted"
      />
    </div>
  </FlotoFixedView>
</template>
<script setup>
import { useRouter } from 'vue-router'
import DetailView from '../components/detail-v2.vue'
import constants from '@/constants'
import { useRoute } from 'vue-router'
defineOptions({
  name: 'TaskView',
})

const router = useRouter()
const route = useRoute()

function handleTicketDeleted() {
  return router.back()
}
</script>
