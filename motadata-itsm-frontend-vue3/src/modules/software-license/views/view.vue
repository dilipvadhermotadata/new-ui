<template>
  <FlotoFixedView>
    <div class="flex-1 overflow-hidden">
      <DetailView
        :use-transition="true"
        :module-name="constants.SOFTWARE_LICENSE"
        :resource-id="route.params.id"
        is-page
        :back-link="modulesStore.getModuleRoute('software-license', undefined)"
        @delete="handleLicenseDeleted"
      />
    </div>
  </FlotoFixedView>
</template>

<script setup>
import { useRouter, useRoute } from 'vue-router'
import constants from '@/constants'
import { useModulesStore } from '@/state/modulesStore'
import DetailView from '../components/detail.vue'

defineOptions({ name: 'SoftwareLicenseView' })

// Prev/next navigation and its shortcut listeners live in detail-header-v2.vue.

const router = useRouter()
const route = useRoute()
const modulesStore = useModulesStore()

const handleLicenseDeleted = () => {
  router.push(modulesStore.getModuleRoute('software-license', undefined))
}
</script>
