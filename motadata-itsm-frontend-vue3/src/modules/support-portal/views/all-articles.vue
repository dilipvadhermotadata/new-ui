<template>
  <KnowledgeList :pre-defined-keyword="keyword" :hidden-columns="['approvalStatus']" />
</template>

<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import KnowledgeList from '@/modules/knowledge/views/list.vue'

defineOptions({ name: 'AllArticles' })

// Composables
const route = useRoute()
const keyword = computed(() => {
  return window.history.state.keyword
})
</script>
