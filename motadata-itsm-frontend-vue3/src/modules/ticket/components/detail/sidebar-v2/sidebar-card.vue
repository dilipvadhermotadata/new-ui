<template>
  <!-- Kept as a named wrapper rather than replaced at each call site: it is the
       sidebar's vocabulary (icon + title + count, always collapsible) and three
       panels already consume this API. The card chrome itself now comes from
       the one shared DetailCard. -->
  <DetailCard
    ref="cardRef"
    collapsible
    :divided="false"
    class="sidebar-card"
    :icon="icon"
    :title="title"
    :count="count"
    :default-open="defaultOpen"
  >
    <template v-if="$slots.header" #header><slot name="header" /></template>
    <template v-if="$slots['header-extra']" #header-extra><slot name="header-extra" /></template>
    <slot />
  </DetailCard>
</template>

<script setup>
import { ref, computed } from 'vue'
import DetailCard from '@/components/detail-card/detail-card.vue'

defineOptions({
  name: 'SidebarCard',
})

defineProps({
  icon: { type: String, default: undefined },
  title: { type: String, default: undefined },
  count: { type: Number, default: undefined },
  defaultOpen: { type: Boolean, default: true },
})

const cardRef = ref(null)
const isOpen = computed(() => cardRef.value?.isOpen ?? false)

defineExpose({
  isOpen,
  open: () => cardRef.value?.open(),
})
</script>
