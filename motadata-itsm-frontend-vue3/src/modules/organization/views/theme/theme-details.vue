<template>
  <div class="flex flex-col flex-1">
    <!-- Section is chosen from the nested sidebar menu (Support Portal /
         Technician Portal / Static Pages); this view just renders the active one. -->
    <Theme v-if="section === 'support_portal'" portal="support-portal" />
    <Theme v-else-if="section === 'technician_portal'" portal="technician-portal" />
    <StaticPages v-else-if="section === 'static_pages'" />
  </div>
</template>

<script setup>
import Theme from './theme.vue'
import StaticPages from './static-pages.vue'

defineOptions({ name: 'ThemeDetails' })

defineProps({
  section: {
    type: String,
    default: 'support_portal',
  },
})
</script>
