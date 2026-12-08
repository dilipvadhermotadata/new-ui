<template>
  <!-- .detail-v2-meta (detail-v2-shell.less) supplies the shared band's
       padding/gap/border-bottom on this same root — the extra classes here
       only override what the collapse-to-"+N" behavior needs different from
       that shared default (no horizontal scroll; entries never wrap to a
       second line). -->
  <div ref="rowRef" class="detail-v2-meta dmr relative min-w-0 flex-nowrap overflow-x-hidden">
    <!-- Visible strip: only entries that fit render here. -->
    <template v-for="(entry, index) in visibleEntries" :key="entry.key">
      <MDivider v-if="index > 0" type="vertical" class="detail-v2-meta-sep" />
      <!-- An entry may opt into a hover card (entry.tooltip) whose CONTENT the
           parent owns via #entry-tooltip — this row stays agnostic about what is
           in it. Trigger is the same .detail-v2-meta-item the measure row below
           renders, so the fit calculation is unaffected. -->
      <MTooltip v-if="entry.tooltip">
        <template #trigger>
          <span class="detail-v2-meta-item">
            <span v-if="entry.label" class="detail-label">{{ entry.label }}</span>
            <slot name="entry-icon" :entry="entry">
              <FlotoDot v-if="entry.color" :size="8" :bg="entry.color" />
            </slot>
            <span v-if="entry.value" class="detail-value" :style="entry.valueStyle">
              <!-- nosemgrep: semgrep.no-value-in-template -->
              {{ entry.value }}
            </span>
            <span v-if="entry.suffix" class="detail-label">{{ entry.suffix }}</span>
          </span>
        </template>
        <slot name="entry-tooltip" :entry="entry" />
      </MTooltip>
      <span v-else class="detail-v2-meta-item">
        <span v-if="entry.label" class="detail-label">{{ entry.label }}</span>
        <slot name="entry-icon" :entry="entry">
          <FlotoDot v-if="entry.color" :size="8" :bg="entry.color" />
        </slot>
        <span v-if="entry.value" class="detail-value" :style="entry.valueStyle">
          <!-- nosemgrep: semgrep.no-value-in-template -->
          {{ entry.value }}
        </span>
        <!-- Optional muted trailer after the value (e.g. a relative "(1 month
             ago)" beside an absolute date) — styled as a label, never counted
             as a separate entry. -->
        <span v-if="entry.suffix" class="detail-label">{{ entry.suffix }}</span>
      </span>
    </template>

    <!-- Rendered after the entries and never collapsed behind "+N": content
         that isn't a label/value entry at all (asset's system-tag chips). It is
         also outside the measure row below, so it doesn't consume entry width —
         a module putting something wide here should expect entries to collapse. -->
    <slot name="trailing" />

    <!-- Status tags close the row, after the last field entry and with no
         divider before or between them — the reference treats them as a
         separate class of thing from the labelled fields. They are the LAST
         items in the fit sequence, so they are the first to fold into "+N"
         when the band narrows — matching the reference prototype, where a
         narrow split panel collapses the SLA tag into the count too. -->
    <template v-for="tag in visibleTags" :key="tag.key">
      <!-- Only tags that actually carry one get a tooltip wrapper — an MTooltip
           with an empty title still opens a bare box on hover. -->
      <MTooltip v-if="tag.tooltip" :title="tag.tooltip">
        <template #trigger>
          <DetailTagPill
            :label="tag.label"
            :tone="tag.tone"
            :icon="tag.icon"
            :clickable="tag.clickable"
            :closable="tag.closable"
            :confirm-message="tag.confirmMessage"
            @click="emit('tag-click', tag)"
            @close="emit('tag-close', tag)"
          />
        </template>
      </MTooltip>
      <DetailTagPill
        v-else
        :label="tag.label"
        :tone="tag.tone"
        :icon="tag.icon"
        :clickable="tag.clickable"
        :closable="tag.closable"
        :confirm-message="tag.confirmMessage"
        @click="emit('tag-click', tag)"
        @close="emit('tag-close', tag)"
      />
    </template>

    <!-- Overflow trigger: only the count decides whether this shows —
         MTooltip (not MPopover, per Figma) lists whatever didn't fit as
         plain "Label: value" lines (tags as their bare label), independent of
         layout reflow. It closes the row: tags fold before entries do, so a
         visible tag always means nothing overflowed. -->
    <template v-if="overflowCount">
      <MDivider v-if="visibleEntries.length" type="vertical" class="detail-v2-meta-sep" />
      <MTooltip placement="bottomLeft">
        <template #trigger>
          <MButton
            variant="transparent"
            :shadow="false"
            class="dmr__more !h-auto shrink-0 !rounded !p-[2px_8px] !text-xs font-medium !text-primary !bg-neutral-darker"
          >
            +{{ overflowCount }}
          </MButton>
        </template>
        <div
          v-for="(entry, index) in overflowEntries"
          :key="entry.key"
          class="dmr__overflow-row"
          :class="{ 'mt-1': index > 0 }"
        >
          <span class="font-semibold">{{ entry.label }}:</span>
          <span v-if="entry.value">
            <!-- nosemgrep: semgrep.no-value-in-template -->
            {{ entry.value }}
          </span>
        </div>
        <div
          v-for="(tag, index) in overflowTags"
          :key="tag.key"
          class="dmr__overflow-row dmr__overflow-tag"
          :class="{ 'mt-1': index > 0 || overflowEntries.length > 0 }"
        >
          <span class="font-semibold">{{ tag.label }}</span>
        </div>
      </MTooltip>
    </template>

    <!-- Offscreen measure row: every entry, real markup, real fonts — the only
         reliable way to know an entry's rendered width without hardcoding one.
         Re-measured on every entries change and on container resize. -->
    <div
      ref="measureRef"
      class="dmr__measure invisible absolute left-0 top-[-9999px] flex items-center whitespace-nowrap pointer-events-none"
      aria-hidden="true"
    >
      <template v-for="(entry, index) in entries" :key="entry.key">
        <MDivider v-if="index > 0" type="vertical" class="detail-v2-meta-sep" />
        <span class="detail-v2-meta-item">
          <span v-if="entry.label" class="detail-label">{{ entry.label }}</span>
          <slot name="entry-icon" :entry="entry">
            <FlotoDot v-if="entry.color" :size="8" :bg="entry.color" />
          </slot>
          <span v-if="entry.value" class="detail-value" :style="entry.valueStyle">
            <!-- nosemgrep: semgrep.no-value-in-template -->
            {{ entry.value }}
          </span>
          <span v-if="entry.suffix" class="detail-label">{{ entry.suffix }}</span>
        </span>
      </template>
      <DetailTagPill
        v-for="tag in tags"
        :key="tag.key"
        class="dmr__measure-tag"
        :label="tag.label"
        :tone="tag.tone"
        :icon="tag.icon"
        :closable="tag.closable"
      />
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount, nextTick } from 'vue'
import DetailTagPill from './detail-tag-pill.vue'

defineOptions({ name: 'DetailMetaRow' })

const props = defineProps({
  /** { key, label, value, color?, valueStyle?, tooltip? }[] — same shape every
   *  module's primary-row-v2.vue already computes for its meta strip. Set
   *  `tooltip: true` to have the entry render through #entry-tooltip. */
  entries: { type: Array, required: true },
  /** Status tag pills closing the row:
   *  { key, label, tone?, icon?, tooltip?, clickable?, closable?, confirmMessage? }[] */
  tags: { type: Array, default: () => [] },
})

const emit = defineEmits(['tag-click', 'tag-close'])

const rowRef = ref(null)
const measureRef = ref(null)
const fitCount = ref(props.entries.length)
let resizeObserver

// "+N more" itself takes room once it appears, so an entry that fit on a full
// row can stop fitting the moment overflow exists — reserve its width up
// front (measured against " more" trigger's own rendered width would need
// another pass; a fixed generous estimate avoids that oscillation instead).
const MORE_PILL_RESERVE_PX = 90
const SEPARATOR_WIDTH_PX = 17 // MDivider + its 10px row gap, measured
const ROW_GAP_PX = 10 // .detail-v2-meta's own gap

function recomputeFit() {
  const container = rowRef.value
  const measure = measureRef.value
  if (!container || !measure) return

  // Entries and tags are one ordered sequence, truncated from the end — so the
  // tags, sitting last, fold into "+N" before any entry does. Widths carry
  // whatever separates the item from the one before it: a divider for entries,
  // the bare row gap for tags (they render with no divider).
  const entryEls = Array.from(measure.querySelectorAll(':scope > .detail-v2-meta-item'))
  const tagEls = Array.from(measure.querySelectorAll(':scope > .dmr__measure-tag'))
  const widths = [
    ...entryEls.map(
      (el, i) => el.getBoundingClientRect().width + (i === 0 ? 0 : SEPARATOR_WIDTH_PX)
    ),
    ...tagEls.map((el) => el.getBoundingClientRect().width + ROW_GAP_PX),
  ]
  // No early return on an empty entry list: a tags-only row (portal hides the
  // field entries) must still fit its tags, not fold them all into "+N".
  if (!widths.length) {
    fitCount.value = 0
    return
  }

  const available = container.clientWidth
  let used = 0
  let count = 0
  for (let i = 0; i < widths.length; i++) {
    const isLast = i === widths.length - 1
    // The reserve only matters once there's something left to collapse —
    // the last item never needs room for a "+N" pill beside it.
    const reserve = isLast ? 0 : MORE_PILL_RESERVE_PX
    if (used + widths[i] + reserve > available) break
    used += widths[i]
    count = i + 1
  }
  // Always show at least one entry rather than collapsing everything behind
  // "+N" when the row is pathologically narrow.
  fitCount.value = Math.max(1, count)
}

const visibleEntryCount = computed(() => Math.min(fitCount.value, props.entries.length))
const visibleEntries = computed(() => props.entries.slice(0, visibleEntryCount.value))
const overflowEntries = computed(() => props.entries.slice(visibleEntryCount.value))
const visibleTags = computed(() =>
  props.tags.slice(0, Math.max(0, fitCount.value - props.entries.length))
)
const overflowTags = computed(() => props.tags.slice(visibleTags.value.length))
const overflowCount = computed(() => overflowEntries.value.length + overflowTags.value.length)

watch([() => props.entries, () => props.tags], () => nextTick(recomputeFit), { deep: true })

onMounted(() => {
  recomputeFit()
  resizeObserver = new ResizeObserver(() => recomputeFit())
  if (rowRef.value) resizeObserver.observe(rowRef.value)
})

onBeforeUnmount(() => {
  resizeObserver?.disconnect()
})
</script>
