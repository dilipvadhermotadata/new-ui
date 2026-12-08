<template>
  <FlotoFixedView>
    <div class="flex-1 overflow-hidden">
      <ComputerDetail
        :use-transition="true"
        :module-name="Constants.VULN_ENDPOINT_SCOPE"
        :config-type="Constants.VULN_ENDPOINT_SCOPE"
        :resource-id="route.params.id"
        :back-link="backRoute"
        @delete="handleDeleted"
      />
    </div>
  </FlotoFixedView>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Constants from '@constants'
import { useModulesStore } from '@/state/modulesStore'
import ComputerDetail from '@modules/computer/components/detail.vue'

defineOptions({ name: 'EndpointScopeView' })

const route = useRoute()
const router = useRouter()
const modulesStore = useModulesStore()

const backRoute = computed(() =>
  modulesStore.getModuleRoute('asset-management', 'endpoint-management', {
    query: { tab: 'endpoint_scopes' },
  })
)

function handleDeleted() {
  router.push(backRoute.value)
}
</script>
