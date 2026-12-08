<template>
  <FlotoScrollView class="panel-activity h-full" suppress-x>
    <div class="sidebar-v2-panel-stack">
      <!-- Read-only, as the legacy Work Log tab was (`disabled: true`): time is
           logged against the project's tasks, this is the roll-up. -->
      <WorkTrackerCard
        :resource="resource"
        :resource-id="resourceId"
        :module-name="moduleName"
        disabled
        :custom-rules="WORKLOG_RULES"
        :history-resource="resource"
      />
    </div>
  </FlotoScrollView>
</template>

<script setup>
import WorkTrackerCard from '@/components/worklog/work-tracker-card.vue'

defineOptions({ name: 'ProjectPanelActivity' })

defineProps({
  resource: { type: Object, default: () => ({}) },
  resourceId: { type: [String, Number], required: true },
  moduleName: { type: String, required: true },
  disabled: { type: Boolean, default: false },
})

// Same rule the legacy tab passed: every task worklog on the project is visible.
const WORKLOG_RULES = { isAllowedWorklogAccessForTask: true }
</script>
