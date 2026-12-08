<template>
  <!-- Bordered card with a grey header bar (title + icon actions) over a white
       body: Impact / Rollout Plan / Backout Plan, and the down-time description.
       `detail-field-card` carries no styling — it is kept as the stable hook
       consumers use to target the root. -->
  <div
    class="detail-field-card overflow-hidden rounded-lg border border-[color:var(--detail-border)] bg-[var(--widget-background,var(--page-background-color))]"
  >
    <!-- py-2 rather than the reference's 10px because our icon button is 24px
         against its 20 — the bar still measures the same 41px. -->
    <div
      class="flex items-center justify-between gap-2 border-b border-[color:var(--detail-border)] bg-[var(--grid-header-hover-bg)] px-4 py-2"
    >
      <!-- flex-1 is what keeps the action group at the end of the bar — with two
           buttons, justify-between alone strands the first one mid-row. -->
      <h5 class="detail-title m-0 min-w-0 flex-1 truncate"><slot name="title" /></h5>
      <!-- Actions style themselves — hosts pass an MButton with the row-action
           utilities on it. Only the row layout belongs to this component. -->
      <span v-if="$slots.actions" class="inline-flex shrink-0 items-center gap-1">
        <slot name="actions" />
      </span>
    </div>
    <!-- Editing: the editor is the body, edge to edge. Its own frame plus this
         padding would read as a double border inside the card. -->
    <div
      class="text-[length:var(--text-body)] leading-[19.5px] text-[var(--detail-text)]"
      :class="editing ? 'p-0' : 'p-4'"
    >
      <slot />
    </div>
  </div>
</template>

<script setup>
import { useSlots } from 'vue'

defineOptions({ name: 'DetailFieldCard' })

defineProps({
  /**
   * Drops the body padding so an editor can sit flush inside the card frame.
   * Consumers that also need to restyle the editor itself should put their own
   * modifier class on this component's root and key off that.
   */
  editing: { type: Boolean, default: false },
})

const $slots = useSlots()
</script>
