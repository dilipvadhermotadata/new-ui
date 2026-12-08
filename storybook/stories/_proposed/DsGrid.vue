<!--
  Proposed Grid ("Suggested" mode). Two-dimensional layout for forms and
  dashboards. Children set their span with <DsGrid.Item> style props or the
  `span` attribute on a wrapping div (see spec).

  columns   12 (default) or a fixed count for card grids
  gap       0 | 8 | 12 | 16 | 24                      (default: 16)
  minItem   auto-fit card grid: min item width in px (ignores columns)

  Child spans: style="grid-column: span 6" or class ds-col-6 (1–12), with
  ds-col-md-* (≥ 768px) and ds-col-lg-* (≥ 1200px) for responsive layouts.
-->
<template>
  <div
    class="ds-grid"
    :class="minItem && 'ds-grid--auto'"
    :style="{
      gap: `${gap}px`,
      gridTemplateColumns: minItem ? `repeat(auto-fill, minmax(${minItem}px, 1fr))` : `repeat(${columns}, minmax(0, 1fr))`,
    }"
  >
    <slot />
  </div>
</template>

<script setup>
defineOptions({ name: 'DsGrid' })
defineProps({
  columns: { type: Number, default: 12 },
  gap: { type: [Number, String], default: 16, validator: (v) => [0, 8, 12, 16, 24].includes(Number(v)) },
  minItem: { type: Number, default: undefined },
})
</script>

<style>
.ds-grid { display: grid; width: 100%; }
.ds-grid > * { min-width: 0; grid-column: span 12; }
.ds-grid > .ds-col-3 { grid-column: span 3; }
.ds-grid > .ds-col-4 { grid-column: span 4; }
.ds-grid > .ds-col-6 { grid-column: span 6; }
.ds-grid > .ds-col-8 { grid-column: span 8; }
.ds-grid > .ds-col-9 { grid-column: span 9; }
.ds-grid > .ds-col-12 { grid-column: span 12; }
@media (min-width: 768px) {
  .ds-grid > .ds-col-md-3 { grid-column: span 3; }
  .ds-grid > .ds-col-md-4 { grid-column: span 4; }
  .ds-grid > .ds-col-md-6 { grid-column: span 6; }
  .ds-grid > .ds-col-md-8 { grid-column: span 8; }
}
@media (min-width: 1200px) {
  .ds-grid > .ds-col-lg-3 { grid-column: span 3; }
  .ds-grid > .ds-col-lg-4 { grid-column: span 4; }
  .ds-grid > .ds-col-lg-6 { grid-column: span 6; }
}
.ds-grid--auto > * { grid-column: auto; }
</style>
