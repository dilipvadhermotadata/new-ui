<template>
  <!-- The pill floats over the bus line; only it should take the pointer. -->
  <div class="flex w-[140px] justify-center pointer-events-none">
    <MTooltip>
      <template #trigger>
        <span
          class="superseded-bus__pill pointer-events-auto flex cursor-help items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[length:var(--text-caption)] font-[500]"
        >
          {{ data.label }}
          <MIcon name="info-circle" size="xs" class="superseded-bus__icon" />
        </span>
      </template>
      {{ data.hint }}
    </MTooltip>
  </div>
</template>

<script setup>
defineOptions({ name: 'SupersededBusLabel' })

defineProps({
  data: { type: Object, default: () => ({}) },
})
</script>

<style lang="less" scoped>
// Colour only: Tailwind never generates arbitrary text/border colour utilities
// in this project, so themed colours have to live in CSS.
.superseded-bus {
  &__pill {
    color: var(--text-color-common-secondary);
    background: var(--page-background-color);
    border-color: var(--border-color);
    box-shadow: var(--shadow-feature-card);
  }

  &__icon {
    color: var(--neutral-light);
  }
}
</style>
