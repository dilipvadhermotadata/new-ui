<!--
  Proposed Skeleton ("Suggested" mode). Placeholder in the shape of the content
  that is loading, so the page does not jump when it arrives.

  preset  text | avatar | form | list | table | card | chart   (default: text)
  rows    lines / rows / fields / bars to draw          (default: 3)
  label   what is loading, for screen readers           (default: "Loading")
          a skeleton has no visible text; the label says it ("Building chart")

  One shimmer, one colour, one radius. Replaces the 15+ product skeletons
  (form, detail-v2, list, card-list, chart, kpi, workflow …) and MPlaceholder with 7 presets.
-->
<template>
  <div class="ds-skel" :class="`ds-skel--${preset}`" role="status" aria-busy="true" :aria-label="label">
    <template v-if="preset === 'text'">
      <span v-for="i in rows" :key="i" class="ds-skel__bar" :style="{ width: i === rows ? '60%' : '100%' }" />
    </template>
    <template v-else-if="preset === 'avatar'">
      <span class="ds-skel__circle" />
      <span class="ds-skel__stack"><span class="ds-skel__bar" style="width: 140px" /><span class="ds-skel__bar ds-skel__bar--sm" style="width: 90px" /></span>
    </template>
    <template v-else-if="preset === 'form'">
      <span v-for="i in rows" :key="i" class="ds-skel__field"><span class="ds-skel__bar ds-skel__bar--sm" style="width: 30%" /><span class="ds-skel__box" /></span>
    </template>
    <template v-else-if="preset === 'list'">
      <span v-for="i in rows" :key="i" class="ds-skel__row">
        <span class="ds-skel__circle ds-skel__circle--sm" />
        <span class="ds-skel__stack" style="flex: 1"><span class="ds-skel__bar" style="width: 70%" /><span class="ds-skel__bar ds-skel__bar--sm" style="width: 40%" /></span>
      </span>
    </template>
    <template v-else-if="preset === 'table'">
      <span class="ds-skel__trow ds-skel__trow--head"><span v-for="c in 4" :key="c" class="ds-skel__bar ds-skel__bar--sm" /></span>
      <span v-for="i in rows" :key="i" class="ds-skel__trow"><span v-for="c in 4" :key="c" class="ds-skel__bar" /></span>
    </template>
    <template v-else-if="preset === 'chart'">
      <span class="ds-skel__bar ds-skel__bar--sm" style="width: 35%" />
      <span class="ds-skel__plot">
        <span v-for="(hgt, i) in bars" :key="i" class="ds-skel__col" :style="{ height: `${hgt}%` }" />
      </span>
    </template>
    <template v-else>
      <span class="ds-skel__box ds-skel__box--media" />
      <span class="ds-skel__bar" style="width: 70%" />
      <span class="ds-skel__bar ds-skel__bar--sm" style="width: 45%" />
    </template>
  </div>
</template>

<script setup>
defineOptions({ name: 'DsSkeleton' })
import { computed } from 'vue'
const props = defineProps({
  preset: { type: String, default: 'text', validator: (v) => ['text', 'avatar', 'form', 'list', 'table', 'card', 'chart'].includes(v) },
  rows: { type: Number, default: 3 },
  label: { type: String, default: 'Loading' },
})
// Chart bars: a fixed, calm rhythm (not random, so the page does not flicker between renders).
const RHYTHM = [55, 80, 40, 95, 65, 75, 35, 85, 50, 70, 60, 90]
const bars = computed(() => RHYTHM.slice(0, Math.max(4, Math.min(props.rows > 3 ? props.rows : 8, 12))))
</script>

<style>
.ds-skel { display: flex; flex-direction: column; gap: 10px; width: 100%; }
.ds-skel--avatar { flex-direction: row; align-items: center; gap: 12px; }
.ds-skel--form { gap: 16px; }
.ds-skel--list { gap: 14px; }
.ds-skel--table { gap: 0; }
.ds-skel__bar, .ds-skel__circle, .ds-skel__box, .ds-skel__col {
  display: block;
  background: linear-gradient(90deg, var(--neutral-lightest) 25%, var(--neutral-lighter) 45%, var(--neutral-lightest) 65%);
  background-size: 300% 100%;
  animation: ds-skel 1.4s ease-in-out infinite;
}
.ds-skel__bar { height: 12px; border-radius: 4px; }
.ds-skel__bar--sm { height: 10px; }
.ds-skel__circle { width: 40px; height: 40px; border-radius: 50%; flex: none; }
.ds-skel__circle--sm { width: 32px; height: 32px; }
.ds-skel__box { height: 32px; border-radius: 4px; }
.ds-skel__box--media { height: 96px; border-radius: 8px; }
.ds-skel__stack { display: flex; flex-direction: column; gap: 8px; }
.ds-skel__field { display: flex; flex-direction: column; gap: 6px; }
.ds-skel__row { display: flex; align-items: center; gap: 12px; }
.ds-skel__trow { display: grid; grid-template-columns: 2fr 1fr 1fr 1fr; gap: 16px; padding: 12px 8px; border-bottom: 1px solid var(--border-color); }
.ds-skel__trow--head { background: var(--neutral-lightest); border-radius: 4px 4px 0 0; }
.ds-skel--chart { gap: 12px; }
.ds-skel__plot { display: flex; align-items: flex-end; gap: 10px; height: 140px; padding-bottom: 1px; border-bottom: 1px solid var(--border-color); }
.ds-skel__col { flex: 1; border-radius: 4px 4px 0 0; }
@keyframes ds-skel { from { background-position: 100% 0; } to { background-position: 0 0; } }
@media (prefers-reduced-motion: reduce) { .ds-skel__bar, .ds-skel__circle, .ds-skel__box, .ds-skel__col { animation: none; } }
</style>
