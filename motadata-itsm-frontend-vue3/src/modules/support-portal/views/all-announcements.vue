<template>
  <AnnouncementList :fetch-fn="fetchAllAnnouncements" :back-link="moduleStore.getRoute()" />
</template>

<script setup>
import AnnouncementList from '@/components/announcement/announcement-list.vue'
import { getAnnouncementForRequesterApi } from '@/modules/organization/announcement-api'
import { useModulesStore } from '@/state/modulesStore'

defineOptions({
  name: 'AllAnnouncements',
})

// Composables
const moduleStore = useModulesStore()

// Methods
const fetchAllAnnouncements = (...args) => {
  return getAnnouncementForRequesterApi(...args)
}
</script>
