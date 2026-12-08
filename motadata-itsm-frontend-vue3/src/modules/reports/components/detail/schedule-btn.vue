<template>
  <FlotoDrawer width="65%">
    <template #trigger="{ open }">
      <MTooltip>
        <template #trigger>
          <MButton
            id="schedule-report-btn"
            shape="circle"
            variant="neutral-lighter"
            :shadow="false"
            :aria-label="t('schedule_report')"
            @click="open"
          >
            <MIcon name="calendar-days" size="md" />
          </MButton>
        </template>
        {{ t('schedule_report') }}
      </MTooltip>
    </template>
    <template #title>
      {{ t('schedule_report') }}
    </template>
    <!-- The same container the list's row action opens. -->
    <ScheduleContainer :report="report" :module-name="Constants.REPORT" />
    <template #actions="{ hide }">
      <MButton id="close-btn" variant="default" @click="hide">{{ t('close') }}</MButton>
    </template>
  </FlotoDrawer>
</template>

<script setup>
import Constants from '@constants'
import { useI18n } from '@/composables/useI18n'
import ScheduleContainer from '../schedule/schedule-container.vue'

defineOptions({ name: 'ReportScheduleBtn' })

defineProps({
  report: { type: Object, required: true },
})

const { t } = useI18n()
</script>
