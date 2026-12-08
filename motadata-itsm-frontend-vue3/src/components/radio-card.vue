<template>
  <div class="flex w-full gap-3" :class="vertical ? 'flex-col items-stretch' : 'items-stretch'">
    <div
      v-for="option in options"
      :key="option.key"
      role="button"
      :tabindex="disabled || option.disabled ? -1 : 0"
      class="min-w-0 flex items-start gap-2 p-3 rounded-lg border border-solid bg-page"
      :class="[
        vertical ? 'w-full' : 'flex-1',
        modelValue === option.key ? 'border-primary' : 'border-neutral-lighter',
        disabled || option.disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer',
      ]"
      @click="handleSelect(option)"
      @keydown.enter="handleSelect(option)"
    >
      <span v-if="indicatorStart && !hideIndicator" class="shrink-0 inline-flex items-center">
        <MIcon
          :name="modelValue === option.key ? 'check-circle' : 'circle'"
          :class="modelValue === option.key ? 'text-primary' : 'text-neutral-light'"
        />
      </span>
      <span class="shrink-0 inline-flex items-center text-neutral-light">
        <img v-if="option.image" :src="option.image" class="w-5 h-5 object-contain" />
        <MIcon v-else-if="option.icon" :name="option.icon" size="lg" />
      </span>
      <span class="flex-1 min-w-0 text-left">
        <span class="block text-[13px] font-medium text-regular leading-snug">
          {{ option.text }}
        </span>
        <span
          v-if="option.description"
          class="block mt-1 text-[11px] text-neutral-light leading-snug"
        >
          {{ option.description }}
        </span>
      </span>
      <span
        v-if="option.count !== undefined"
        class="shrink-0 min-w-[22px] px-1.5 rounded-full bg-neutral-lightest text-center text-[11px] font-medium text-neutral"
      >
        {{ option.count }}
      </span>
      <span v-if="!indicatorStart && !hideIndicator" class="shrink-0 inline-flex items-center">
        <MIcon
          :name="modelValue === option.key ? 'check-circle' : 'circle'"
          :class="modelValue === option.key ? 'text-primary' : 'text-neutral-light'"
        />
      </span>
    </div>
  </div>
</template>

<script setup>
defineOptions({ name: 'RadioCard' })

const props = defineProps({
  modelValue: { type: [String, Number], default: undefined },
  options: { type: Array, default: () => [] },
  disabled: { type: Boolean, default: false },
  // Stack the cards instead of laying them out in a row. Off by default so existing callers are unchanged.
  vertical: { type: Boolean, default: false },
  // Put the selection indicator before the label instead of after it. Off by default, as above.
  indicatorStart: { type: Boolean, default: false },
  // Drop the check-circle, e.g. when the cards act as tabs. Off by default, as above.
  hideIndicator: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue'])

function handleSelect(option) {
  if (props.disabled || option.disabled) {
    return
  }
  emit('update:modelValue', option.key)
}
</script>
