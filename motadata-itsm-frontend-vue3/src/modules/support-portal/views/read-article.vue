<template>
  <Read :id="+route.params.id" :back-link="modulesStore.getRoute('all-articles')" />
</template>

<script setup>
import { useRoute } from 'vue-router'
import { useModulesStore } from '@/state/modulesStore'
import Read from '@/modules/knowledge/views/read.vue'

defineOptions({ name: 'ReadArticle' })

// Composables
const route = useRoute()
const modulesStore = useModulesStore()
</script>
