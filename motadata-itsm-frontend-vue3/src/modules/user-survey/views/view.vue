<template>
  <FlotoFixedView>
    <div class="flex-1 overflow-hidden">
      <!-- Prev/next and their shortcuts live in the V2 header (detail-header-v2.vue). -->
      <DetailView
        :use-transition="true"
        :module-name="Constants.USER_SURVEY"
        :resource-id="route.params.id"
        @delete="handleTicketDeleted"
      />
    </div>
  </FlotoFixedView>
</template>

<script setup>
import { useRoute, useRouter } from 'vue-router'
import Constants from '@constants'
import DetailView from '../components/detail.vue'

defineOptions({ name: 'UserSurveyView' })

const route = useRoute()
const router = useRouter()

function handleTicketDeleted() {
  return router.back()
}
</script>
