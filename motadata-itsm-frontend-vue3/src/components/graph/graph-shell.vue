<template>
  <!-- The app header sits in a higher stacking context, so fullscreen has to
       leave this subtree entirely rather than out-bid it on z-index. -->
  <Teleport to="body" :disabled="!isFullscreen">
    <div
      ref="rootEl"
      v-bind="$attrs"
      tabindex="0"
      class="graph-shell outline-none"
      :class="isFullscreen ? 'graph-shell--fullscreen' : windowedClass"
    >
      <slot />
    </div>
  </Teleport>
</template>

<script setup>
import { ref } from 'vue'

// <Teleport> roots drop fallthrough attrs — bind them onto the canvas by hand.
defineOptions({ name: 'GraphShell', inheritAttrs: false })

defineProps({
  isFullscreen: { type: Boolean, default: false },
  // Layout the canvas needs only while it sits inside the page, e.g. bleeding
  // past a tab's padding — dropped the moment it goes fullscreen.
  windowedClass: { type: String, default: '' },
})

const rootEl = ref(null)

// The host needs the real element: to ask whether it holds the focus, to
// observe its size, and to anchor popups inside it while fullscreen.
defineExpose({ rootEl })
</script>

<style lang="less" scoped>
// Scoped CSS, not utilities: a host passes its own positional class (the
// relationship canvas is `relative`), and two Tailwind position utilities are
// the same specificity — which one wins would come down to their output order.
// The scope attribute puts these a class ahead, so fullscreen always lands.
.graph-shell--fullscreen {
  position: fixed;
  inset: 0;
  // Above the app header.
  z-index: 2000;
  background: var(--page-background-color);

  // A host may set an inline pixel height; only !important beats a style attribute.
  width: 100vw !important;
  height: 100vh !important;
  max-height: none !important;
}
</style>
