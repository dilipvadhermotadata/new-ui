<template>
  <FlotoDrawer :open="open" width="40%" placement="right" @hide="emit('update:open', false)">
    <template #title>
      {{ title }}
    </template>
    <div class="space-y-3">
      <div
        v-for="status in points"
        :key="status.key"
        class="flex items-center justify-between rounded border border-solid border-neutral-lighter bg-neutral-lightest p-4"
      >
        <span class="text-neutral-darker">{{ status.name }}</span>
        <span class="font-semibold">{{ status.y }}</span>
      </div>
    </div>
  </FlotoDrawer>
</template>

<script setup>
defineOptions({ name: 'ExecutionStatusBreakdownDrawer' })

// Serves both the full execution-status breakdown and the narrower "Other" one, so the heading
// comes from the caller rather than being baked in.
defineProps({
  open: { type: Boolean, default: false },
  points: { type: Array, default: () => [] },
  title: { type: String, default: '' },
})

const emit = defineEmits(['update:open'])
</script>
