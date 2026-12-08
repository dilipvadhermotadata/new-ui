<template>
  <FlotoFixedView>
    <div class="flex-1 overflow-hidden">
      <DetailView
        :use-transition="true"
        :module-name="constants.PROJECT"
        :resource-id="route.params.id"
        @delete="handleProjectDeleted"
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
  name: 'ProjectViewPage',
})

// Prev/next navigation and its keyboard shortcut live in the shared
// DetailHeaderV2 now — nothing page-level to wire here.
const route = useRoute()
const router = useRouter()
const modulesStore = useModulesStore()

const handleProjectDeleted = () => {
  router.replace(modulesStore.getModuleRoute('project', ''))
}
</script>
