<template>
  <!-- Shared node row used by the "Next Node Selection" slots AND the Loop's
       "First Node" section, so both look identical. Two states:
         • target set  → filled white card: tinted type-icon tile + title (click opens it)
         • no target   → dashed "add a step" box: plus-square + hint (click opens picker) -->
  <MButton
    variant="transparent"
    :class="[
      'wf-node-row flex w-full text-left items-center gap-2 rounded-lg border wf-border px-2 py-2 bg-(--page-background-color) cursor-pointer',
      { 'border-dashed': !target },
    ]"
    @click="$emit('activate')"
  >
    <template v-if="target">
      <WfNodeIcon :node-type="target.type" size="sm" />
      <span class="text-(length:--wf-text-13) font-medium wf-text-primary truncate">
        {{ target.title }}
      </span>
    </template>
    <template v-else>
      <MIcon name="plus-square" size="md" class="text-neutral-light" aria-hidden="true" />
      <span class="text-(length:--wf-text-11) text-neutral-light truncate">{{ hint }}</span>
    </template>
  </MButton>
</template>

<script setup>
import WfNodeIcon from './WfNodeIcon.vue'

defineOptions({ name: 'WfNodeRow' })

defineProps({
  // The connected node (filled state). Null → dashed "add a step" state.
  target: { type: Object, default: null },
  // Hint text shown in the empty (dashed) state.
  hint: { type: String, default: '' },
})

defineEmits(['activate'])
</script>

<style lang="less" scoped>
// MButton renders an Ant .ant-btn (inline-block, fixed height, centred content,
// span wrapper). These rows are full-width clickable rows — restore the row layout
// so the icon + title sit left-aligned exactly as a plain <button> would.
.wf-node-row.ant-btn {
  display: flex !important;
  width: 100% !important;
  height: auto !important;
  justify-content: flex-start;
  text-align: left;
  box-shadow: none;
  // Ant ships a default 15px horizontal padding that overrides the row's `px-2`;
  // force the intended 8px so the icon sits snug to the left border.
  padding: 8px !important;
  // The `transparent` variant forces `border-color: transparent !important`, which
  // wipes the row's `border wf-border`. Restore it.
  border: 1px solid var(--border-color) !important;
  background: var(--page-background-color) !important;

  > span {
    display: contents;
  }

  // ...but the connected-node icon tile must keep its own box — `display: contents`
  // generates no box, so its tinted background stopped painting. Re-assert flex.
  > span.flex {
    display: flex !important;
  }
}

// Empty "add a step" row: keep it dashed once the border colour is forced back.
.wf-node-row.border-dashed.ant-btn {
  border-style: dashed !important;

  &:hover,
  &:focus,
  &:focus-visible {
    border: 1px dashed var(--primary-button-hover-bg) !important;
  }
}

// Visible keyboard-focus indicator (renders a real <button>).
button.wf-node-row:focus-visible {
  outline: 2px solid var(--primary);
  outline-offset: 2px;
}
</style>
