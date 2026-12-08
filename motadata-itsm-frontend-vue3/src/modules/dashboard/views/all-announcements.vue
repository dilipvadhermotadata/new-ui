<template>
  <AnnouncementList
    :fetch-fn="fetchAllAnnouncements"
    :back-link="{ name: 'dashboard' }"
    show-owner
  />
</template>

<script setup>
import { getAnnouncementForTechniciansApi } from '@/modules/organization/announcement-api'
import AnnouncementList from '@/components/announcement/announcement-list.vue'

const fetchAllAnnouncements = (...args) => {
  return getAnnouncementForTechniciansApi(...args)
}
</script>
