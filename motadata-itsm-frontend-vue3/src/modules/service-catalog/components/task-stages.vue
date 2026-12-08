<template>
  <div class="flex flex-col w-full px-3">
    <div class="py-2 rounded">
      <template v-for="stage in totalStages" :key="stage.stage">
        <div>
          <TaskStage
            :parent-id="parentId"
            :stage="stage.stage"
            @start-dragging="emit('start-dragging')"
            @stop-dragging="emit('stop-dragging')"
          />
          <MDivider v-if="stage.stage < 15" class="mt-0 mb-1" />
        </div>
      </template>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import Range from 'lodash/range'
import TaskStage from './task-stage.vue'

defineOptions({ name: 'TaskStages' })

const props = defineProps({
  parentId: { type: Number, required: true },
})

const emit = defineEmits(['start-dragging', 'stop-dragging'])

const totalStages = computed(() => {
  const stages = []
  Range(1, 16).forEach((r) => {
    stages.push({ stage: r })
  })
  return stages
})
</script>
