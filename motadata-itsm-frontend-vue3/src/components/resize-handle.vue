<template>
  <div class="resize-handle" @mousedown="emit('resize-start', $event)">
    <span class="resize-handle-grip" aria-hidden="true">
      <span v-for="n in 6" :key="n" class="resize-handle-grip-dot" />
    </span>
  </div>
</template>

<script setup>
defineOptions({
  name: 'ResizeHandle',
})

const emit = defineEmits(['resize-start'])
</script>

<style scoped>
.resize-handle {
  position: relative;
  width: 10px;
  flex-shrink: 0;
  cursor: col-resize;
  background: transparent;
  display: flex;
  align-items: center;
  justify-content: center;
}

/* Neither neighboring panel draws its own border-left anymore (that would
   double up into a second, separate line) — this line, centered in the
   handle's own box, IS the border between them. Keeping it fully inside the
   handle's own box (instead of flush against an edge) means it never
   overflows into a sibling's box, so there's no z-index/paint-order fight
   with whatever that sibling renders (e.g. a scroll shadow) that could clip
   it lopsided. */
.resize-handle::before {
  content: '';
  position: absolute;
  top: 0;
  bottom: 0;
  left: 50%;
  width: 1px;
  transform: translateX(-50%);
  background: var(--border-color);
  transition:
    background 0.15s,
    width 0.15s;
}
.resize-handle:hover::before {
  width: 2px;
  background: var(--primary);
}

/* Dot-grid grip pill — same pattern as the workflow builder's own side-pane
   resizer (WorkflowBuilder.vue's .wf-side-pane__grip), reused here for a
   consistent resize-handle look app-wide instead of this component's own,
   plainer hover box. A rounded capsule holding a 2×3 dot grid, hidden until
   the handle is hovered or actively being dragged. */
.resize-handle-grip {
  display: grid;
  grid-template-columns: repeat(2, 2px);
  grid-auto-rows: 2px;
  gap: 3px;
  align-content: center;
  justify-content: center;
  flex-shrink: 0;
  width: 16px;
  height: 30px;
  background: var(--page-background-color);
  border: 1px solid var(--border-color);
  border-radius: 8px;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.1);
  opacity: 0;
  transition: opacity 0.15s ease;
  position: relative;
  z-index: 1;
}
.resize-handle-grip-dot {
  width: 2px;
  height: 2px;
  background: var(--neutral-regular);
  border-radius: 50%;
}
.resize-handle:hover .resize-handle-grip,
.resize-handle:active .resize-handle-grip {
  opacity: 1;
  border-color: var(--primary);
}
.resize-handle:hover .resize-handle-grip-dot,
.resize-handle:active .resize-handle-grip-dot {
  background: var(--primary);
}
</style>
