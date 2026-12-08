<template>
  <div class="superseded-center w-[208px]">
    <div class="superseded-center__card flex items-center gap-2.5 rounded-lg border-2 px-3 py-2.5">
      <span
        class="superseded-center__icon flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg"
      >
        <MIcon name="package" size="md" />
      </span>
      <div class="min-w-0 flex-1 text-left">
        <MTooltip>
          <template #trigger>
            <div
              class="superseded-center__title truncate text-[length:var(--text-sm)] font-semibold"
            >
              {{ data.title || '---' }}
            </div>
          </template>
          {{ data.title }}
        </MTooltip>
        <div class="superseded-center__id truncate text-[length:var(--text-caption)] font-[500]">
          {{ data.displayId || data.kbId || '---' }}
        </div>
      </div>
    </div>

    <GraphHandles />
  </div>
</template>

<script setup>
import GraphHandles from '@/components/graph/graph-handles.vue'

defineOptions({ name: 'SupersededCenterNode' })

defineProps({
  data: { type: Object, default: () => ({}) },
})
</script>

<style lang="less" scoped>
// Colour only: Tailwind never generates arbitrary text/border colour utilities
// in this project, so themed colours have to live in CSS.
.superseded-center {
  &__card {
    background: color-mix(in srgb, var(--primary) 6%, var(--page-background-color));
    border-color: var(--primary);
    box-shadow: 0 2px 8px color-mix(in srgb, var(--primary) 18%, transparent);
  }

  &__icon {
    // Follows --primary's inverse, so the glyph survives a theme flip.
    color: var(--page-background-color);
    background: var(--primary);
  }

  &__title {
    color: var(--text-color-common-primery);
  }

  &__id {
    color: var(--text-color-common-secondary);
  }
}
</style>
