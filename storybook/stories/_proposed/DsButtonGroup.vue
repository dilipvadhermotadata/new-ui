<!--
  Proposed ButtonGroup (Suggested Design System, approved prototype 2026-12-11).
  Buttons drawn as one attached control: shared 1px borders, corners only on the outer ends.
  Example: "refresh | 5m ▾" (refresh now + auto-refresh interval).

  label   accessible name of the group (role="group")
  slots   default: our Buttons (secondary)
-->
<template>
  <div class="ds-btn-group" role="group" :aria-label="label">
    <slot />
  </div>
</template>

<script setup>
defineOptions({ name: 'DsButtonGroup' })
defineProps({ label: { type: String, default: undefined } })
</script>

<style>
.ds-btn-group { display: inline-flex; vertical-align: middle; }
.ds-btn-group > .ds-btn,
.ds-btn-group > * > .ds-btn { border-radius: 0; }
.ds-btn-group > :not(:first-child) { margin-inline-start: -1px; }
.ds-btn-group > .ds-btn:first-child,
.ds-btn-group > :first-child > .ds-btn { border-start-start-radius: 4px; border-end-start-radius: 4px; }
.ds-btn-group > .ds-btn:last-child,
.ds-btn-group > :last-child > .ds-btn { border-start-end-radius: 4px; border-end-end-radius: 4px; }
/* the hovered or focused part draws its border on top of its neighbour */
.ds-btn-group .ds-btn:hover, .ds-btn-group .ds-btn:focus-visible { position: relative; z-index: 1; }
</style>
