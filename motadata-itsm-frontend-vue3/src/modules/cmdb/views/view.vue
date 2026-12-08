<template>
  <FlotoFixedView>
    <div class="flex-1 overflow-hidden">
      <DetailView
        :use-transition="true"
        :module-name="route.params.ciType"
        :resource-id="route.params.id"
        :back-link="backLink"
        @delete="handleassetDeleted"
      />
    </div>
  </FlotoFixedView>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useModulesStore } from '@state/modulesStore'
import DetailView from '@src/modules/asset/components/detail.vue'

defineOptions({
  name: 'CiView',
})

// Prev/next navigation (buttons and the keyboard shortcut) lives in the shared
// DetailHeaderV2 the asset detail renders; a second copy here double-fired it.
const route = useRoute()
const router = useRouter()
const modulesStore = useModulesStore()

const backLink = computed(() => {
  return modulesStore.getModuleRoute('cmdb', '', {
    params: { ciType: route.params.ciType },
  })
})

const handleassetDeleted = () => {
  return router.back()
}
</script>
