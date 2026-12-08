<template>
  <FlotoFixedView>
    <div class="flex-1 overflow-hidden">
      <DetailView
        :use-transition="true"
        :module-name="constants.CONTRACT"
        :resource-id="route.params.id"
        is-page
        :back-link="modulesStore.getModuleRoute('contract', undefined)"
        @delete="handleDeleted"
      />
    </div>
  </FlotoFixedView>
</template>

<script setup>
import { useRoute, useRouter } from 'vue-router'
import DetailView from '../components/detail.vue'
import { useModulesStore } from '@/state/modulesStore'
import constants from '@/constants'

defineOptions({
  name: 'ContractView',
})

// Prev/next navigation and its next-page/previous-page shortcut listeners live
// in detail-header-v2.vue — a second listener here would double-fire.

const route = useRoute()
const router = useRouter()
const modulesStore = useModulesStore()

function handleDeleted() {
  router.push(modulesStore.getModuleRoute('contract', undefined))
}
</script>
