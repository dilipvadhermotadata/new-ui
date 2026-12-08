<template>
  <MRow>
    <MCol :size="12">
      <FlotoForm>
        <BaselineAutoAssignment :model-value="resource" :disabled="disabled" />
        <template #submit>
          <span />
        </template>
      </FlotoForm>
    </MCol>
  </MRow>
</template>

<script setup>
import BaselineAutoAssignment from '../../baseline-auto-assignment.vue'

defineOptions({ name: 'BaselineAutoAssignmentTab' })

defineProps({
  resource: { type: Object, required: true },
  disabled: { type: Boolean, default: false },
})
</script>
