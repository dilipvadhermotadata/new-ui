<template>
  <FlotoFixedView>
    <FormRulesProvider
      :key="`${route.params.ticketType}-${route.params.id}`"
      :module-name="route.params.ticketType"
    >
      <div class="flex-1 overflow-hidden">
        <DetailView
          :use-transition="true"
          :module-name="route.params.ticketType"
          :resource-id="route.params.id"
          is-page
          :sidebar-width="{ size: 2 }"
          :detail-width="{ size: 10 }"
          :back-link="modulesStore.getModuleRoute('ticket', undefined)"
          @delete="handleTicketDeleted"
        />
      </div>
    </FormRulesProvider>
  </FlotoFixedView>
</template>

<script setup>
import { useRoute, useRouter } from 'vue-router'
import FormRulesProvider from '@/components/providers/form-rules-provider/form-rules-provider.vue'
import DetailView from '../components/detail.vue'
import { useModulesStore } from '@/state/modulesStore'

const route = useRoute()
const router = useRouter()
const modulesStore = useModulesStore()

function handleTicketDeleted() {
  router.push(
    modulesStore.getModuleRoute('ticket', undefined, {
      params: { ticketType: route.params.ticketType },
    })
  )
}
</script>
