<template>
  <div class="flex items-start justify-between gap-4 mb-4">
    <div>
      <span class="block text-body font-medium text-[var(--neutral-darkest)]">{{ title }}</span>
      <p v-if="description" class="block mt-1 mb-0 text-sm leading-snug text-muted">
        {{ description }}
      </p>
    </div>
    <MSwitch
      :checked="checked"
      checked-children="ON"
      un-checked-children="OFF"
      :disabled="disabled"
      @change="$emit('change', $event)"
    />
  </div>
</template>

<script setup>
defineOptions({ name: 'SwitchRow' })

defineProps({
  title: { type: String, required: true },
  description: { type: String, default: undefined },
  checked: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
})

defineEmits(['change'])
</script>
