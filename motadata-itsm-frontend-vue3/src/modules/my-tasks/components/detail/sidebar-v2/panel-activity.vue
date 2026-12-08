<template>
  <FlotoScrollView class="panel-activity h-full" suppress-x>
    <div class="sidebar-v2-panel-stack">
      <WorkTrackerCard
        :resource="resource"
        :resource-id="resourceId"
        module-name="task"
        :disabled="disabled"
        :custom-rules="worklogRules"
        :history-resource="resource"
      />

      <AttachmentsCard :resource="resource" :disabled="disabled" :update-api="saveAttachments" />
    </div>
  </FlotoScrollView>
</template>

<script setup>
import { computed } from 'vue'
import WorkTrackerCard from '@/components/worklog/work-tracker-card.vue'
import AttachmentsCard from '@/components/attachments/attachments-card.vue'
import { useCustomRulesComputed } from '@/state/custom-rules/helpers'
import Constants from '@/constants'

defineOptions({ name: 'MyTaskPanelActivity' })

const props = defineProps({
  resource: { type: Object, default: () => ({}) },
  resourceId: { type: [String, Number], required: true },
  disabled: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue'])

const { getWorklogAccess } = useCustomRulesComputed()

// Same add access the task drawer grants: project tasks follow the project's
// worklog rule, every other task is open to anyone who can see it.
const worklogRules = computed(() =>
  props.resource.moduleName === Constants.PROJECT
    ? { allowedWorklogAccess: getWorklogAccess(Constants.PROJECT) || '' }
    : { isAllowedWorklogAccessForTask: true }
)

// The task drawer owns the save, so the card's write goes up as a field patch.
function saveAttachments({ fileAttachments }) {
  emit('update:modelValue', { fileAttachments })
}
</script>
