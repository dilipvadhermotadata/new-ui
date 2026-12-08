<template>
  <FlotoFixedView>
    <FlotoPageHeader
      :back-link="moduleManager.getModuleRoute('ticket')"
      use-divider
      :title="tc('change_schedule_conflict')"
    />
    <div class="detail-layout">
      <ChangeScheduleConflict
        v-if="hasChangeScheduleConflict"
        :key="`${changeDates.startDate}${changeDates.endDate}`"
        :change-dates="changeDates"
        default-view="calendar"
        scrollable
      />
    </div>
  </FlotoFixedView>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import ChangeScheduleConflict from './change-schedule-conflict.vue'
import { useI18n } from '@/composables/useI18n'
import moduleManager from '@/modules'

defineOptions({
  name: 'ChangeListPage',
})

// Composables
const route = useRoute()
const { tc } = useI18n()

// Computed
const changeDates = computed(() => {
  return {
    startDate: +route.query.startDate,
    endDate: +route.query.endDate,
  }
})

const hasChangeScheduleConflict = computed(() => {
  return (
    changeDates.value.startDate &&
    changeDates.value.endDate &&
    changeDates.value.endDate >= changeDates.value.startDate
  )
})
</script>
