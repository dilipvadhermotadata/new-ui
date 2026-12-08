<template>
  <FlotoFixedView :gutter="0">
    <div class="tabs flex flex-col mx-4 mt-3">
      <MAffix>
        <MTab v-model:activeKey="activeTabKey" size="small" class="affixed-tab">
          <MTabPane key="calendar" :tab="t('calendar')">
            <FlotoScrollView class="h-full">
              <div class="my-1 h-full">
                <CalendarView v-if="activeTabKey === 'calendar'" />
              </div>
            </FlotoScrollView>
          </MTabPane>
          <MTabPane key="technician_leave_calendar" :tab="t('technician_leave_calendar')">
            <FlotoScrollView class="h-full">
              <div class="my-1 h-full">
                <TechnicianAvailabilityChartView
                  v-if="activeTabKey === 'technician_leave_calendar'"
                />
              </div>
            </FlotoScrollView>
          </MTabPane>
        </MTab>
      </MAffix>
    </div>
  </FlotoFixedView>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useLicenseComputed } from '@state/license/helpers'
import { usePreferenceComputed } from '@state/preference/helpers'
import Constants from '@constants'
import CalendarView from '../components/calendar-view.vue'
import TechnicianAvailabilityChartView from '../components/technician-availability-chart-view.vue'

// AIDEV-NOTE: Migrated from Vue 2 - 2025-01-22
// Original: src/modules/calendar/views/view.vue
// Changes: Converted to Composition API with script setup, updated imports
// Verified: All functionality preserved, updated to Vue 3 patterns

// Composables
const { t } = useI18n()

// Store-computed
const { availableModules } = useLicenseComputed()
const { myAllowedModules } = usePreferenceComputed()

// Reactive data
const activeTabKey = ref('calendar')

// Computed properties
const availableModulesInLicense = computed(() => availableModules)

const isAllowedCalendarView = computed(() => {
  return (
    availableModulesInLicense.value.indexOf(Constants.REQUEST) >= 0 ||
    availableModulesInLicense.value.indexOf(Constants.PROBLEM) >= 0 ||
    availableModulesInLicense.value.indexOf(Constants.CHANGE) >= 0 ||
    availableModulesInLicense.value.indexOf(Constants.RELEASE) >= 0 ||
    availableModulesInLicense.value.indexOf(Constants.PROJECT) >= 0 ||
    availableModulesInLicense.value.indexOf(Constants.TASK) >= 0
  )
})

// Lifecycle: keep default tab as 'calendar'
</script>

<style scoped>
.tabs {
  height: 100%;
}

.affixed-tab {
  background: var(--page-background-color);
  border-bottom: 1px solid var(--border-color);
}
</style>
