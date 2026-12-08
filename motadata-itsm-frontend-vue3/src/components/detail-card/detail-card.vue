<template>
  <!-- `key="panel"` (not just `stable-key`) is what Ant's Collapse actually
       reads to match against active-key — it inspects the slot children's
       vnode.key directly, one level above MCollapsePanel's own template. -->
  <MCollapse
    v-if="collapsible"
    :active-key="activeKeys"
    :bordered="false"
    expand-icon-position="end"
    class="detail-card detail-card--collapsible"
    :class="chromeClass"
    @change="handleToggle"
  >
    <MCollapsePanel key="panel" stable-key="panel">
      <template #header>
        <slot name="header">
          <DetailCardHeader v-bind="headerProps" />
        </slot>
      </template>
      <!-- Ant does NOT stop click propagation on #extra content — the whole
           header row shares one click handler, so anything passed here that
           shouldn't also toggle the card must add @click.stop itself. -->
      <template v-if="$slots['header-extra']" #extra>
        <slot name="header-extra" />
      </template>
      <slot />
    </MCollapsePanel>
  </MCollapse>

  <!-- Section variant: the prototype's banded content card (Purchase Details)
       — icon in a tinted badge on a header band, the body below a hairline,
       an optional tinted footer. Header is its own row, body its own box. -->
  <div
    v-else-if="variant === 'section'"
    class="detail-card detail-card--section"
    :class="chromeClass"
  >
    <div
      v-if="hasHeader"
      class="detail-card__head detail-card__band flex items-center justify-between gap-3"
      :class="{ 'is-plain': !banded }"
    >
      <slot name="header">
        <span class="dc-head flex min-w-0 flex-1 items-center gap-2.5">
          <IconTile v-if="icon" :icon="icon" icon-size="sm" :radius="10" color="var(--primary)" />
          <MTooltip placement="top">
            <template #trigger>
              <span class="dc-head__title detail-title truncate">{{ title }}</span>
            </template>
            {{ title }}
          </MTooltip>
        </span>
      </slot>
      <span
        v-if="$slots['header-actions']"
        class="detail-card__actions flex shrink-0 items-center gap-2"
      >
        <slot name="header-actions" />
      </span>
    </div>
    <div class="detail-card__body" :class="{ 'p-5': padded }">
      <slot />
    </div>
    <div v-if="$slots.footer" class="detail-card__footer detail-card__foot">
      <slot name="footer" />
    </div>
  </div>

  <div v-else class="detail-card" :class="chromeClass">
    <div v-if="hasHeader" class="detail-card__head flex items-start justify-between gap-3">
      <slot name="header">
        <DetailCardHeader v-bind="headerProps" />
      </slot>
      <span
        v-if="$slots['header-actions']"
        class="detail-card__actions flex shrink-0 items-center gap-2"
      >
        <slot name="header-actions" />
      </span>
    </div>
    <div
      v-if="$slots.meta"
      class="detail-card__meta mt-2.5 flex flex-wrap items-center gap-x-6 gap-y-2"
    >
      <slot name="meta" />
    </div>
    <slot />
    <div v-if="$slots.footer" class="detail-card__footer mt-3"><slot name="footer" /></div>
  </div>
</template>

<script setup>
import { ref, computed, useSlots } from 'vue'
import DetailCardHeader from './detail-card-header.vue'
import IconTile from '@/components/icon-tile.vue'

defineOptions({
  name: 'DetailCard',
})

const props = defineProps({
  collapsible: { type: Boolean, default: false },
  defaultOpen: { type: Boolean, default: true },
  /** Off renders no chrome, so a consumer on a non-redesigned surface (my-tasks,
   * support portal) keeps its flat row from the same markup. */
  bordered: { type: Boolean, default: true },
  dense: { type: Boolean, default: false },
  /** Off for cards that section their own body and need edge-to-edge rules. */
  padded: { type: Boolean, default: true },
  /** Section variant: the band's gradient and hairline; off for a card nested in another. */
  banded: { type: Boolean, default: true },
  /** Rule between header and body: drawn on content cards (tasks, approvals) but
   * not on sidebar property panels, which read as one continuous block. */
  divided: { type: Boolean, default: true },
  /** Hover accent on the border — relation cards are navigable, task rows are not. */
  interactive: { type: Boolean, default: false },
  /** Reveals #header-actions only on hover/focus, as the prototype's task rows do. */
  hoverActions: { type: Boolean, default: false },
  /** 'section' is the banded content card (icon-badge header strip, hairline,
   * padded body, tinted footer) used by Purchase Details. Non-collapsible only. */
  variant: {
    type: String,
    default: 'default',
    validator: (v) => ['default', 'section'].includes(v),
  },

  // — forwarded to DetailCardHeader —
  icon: { type: String, default: undefined },
  pill: { type: String, default: undefined },
  title: { type: String, default: undefined },
  subtitle: { type: String, default: undefined },
  count: { type: Number, default: undefined },
  status: { type: Object, default: undefined },
  titlePlacement: { type: String, default: 'inline' },
})

/** Lets a consumer lazy-load its body the first time the card is expanded. */
const emit = defineEmits(['update:open'])

const slots = useSlots()

const activeKeys = ref(props.defaultOpen ? ['panel'] : [])
const isOpen = computed(() => activeKeys.value.includes('panel'))

const handleToggle = (keys) => {
  // Ant emits a bare key (not an array) in accordion mode; normalize so
  // `isOpen` can't blow up on a consumer that turns that on later.
  activeKeys.value = Array.isArray(keys) ? keys : keys == null ? [] : [keys]
  emit('update:open', isOpen.value)
}

const hasHeader = computed(
  () =>
    !!slots.header ||
    !!slots['header-actions'] ||
    [props.icon, props.pill, props.title, props.subtitle, props.status].some((v) => v != null) ||
    props.count != null
)

const headerProps = computed(() => ({
  icon: props.icon,
  pill: props.pill,
  title: props.title,
  subtitle: props.subtitle,
  count: props.count,
  status: props.status,
  titlePlacement: props.titlePlacement,
}))

const chromeClass = computed(() => ({
  'is-bordered': props.bordered,
  'is-dense': props.dense,
  'is-padded': props.padded,
  'is-divided': props.divided,
  'is-interactive': props.interactive,
  'has-hover-actions': props.hoverActions,
}))

defineExpose({
  isOpen,
  open: () => {
    activeKeys.value = ['panel']
  },
})
</script>

<style scoped>
/* One card definition for the whole detail surface. The prototype uses a
   single card everywhere — measured 1px border, 10px radius, page fill — and
   this had previously been re-implemented five times at five different radii
   (8 / 10 / 10 / 12 / 14). */
/* Flat branch only. The collapsible branch draws its border on the inner
   .ant-collapse-item instead (see below) — putting one here too gave every
   collapsible card two concentric 1px borders 1px apart, which reads as a 2px
   double rule. The prototype has a single 1px border on both card kinds. */
.detail-card.is-bordered:not(.detail-card--collapsible) {
  margin-bottom: 12px;
  border: 1px solid var(--detail-border);
  border-radius: 10px;
  background: var(--page-background-color);
}

.detail-card.is-bordered.is-padded:not(.detail-card--collapsible) {
  padding: 12px 14px;
}

.detail-card.is-bordered.is-dense:not(.detail-card--collapsible) {
  margin-bottom: 8px;
}

/* Prototype's task row: measured 12px 14px 12px 8px — the narrower left inset
   makes room for the leading done-state checkbox. */
.detail-card.is-bordered.is-dense.is-padded:not(.detail-card--collapsible) {
  padding: 12px 14px 12px 8px;
}

/* Split the same way the border is: whichever element owns the border is the
   one that can recolour it on hover. */
.detail-card.is-interactive:not(.detail-card--collapsible):hover {
  border-color: var(--detail-accent);
}

/* Shorthand + !important: the resting rule sets border-bottom-color !important,
   which a plain border-color cannot beat — the bottom edge stayed grey. */
.detail-card--collapsible.is-interactive:hover :deep(.ant-collapse-item) {
  border: 1px solid var(--primary) !important;
}

/* Row actions are hover-only in the prototype. Targets every button rather
   than a class — FlotoDeleteBtn renders a plain .ant-btn. Kept focus-within so
   keyboard users can still reach them. */
.detail-card.has-hover-actions .detail-card__actions :deep(button) {
  opacity: 0;
  transition:
    opacity 0.15s,
    background-color 0.15s,
    color 0.15s;
}

.detail-card.has-hover-actions:hover .detail-card__actions :deep(button),
.detail-card.has-hover-actions:focus-within .detail-card__actions :deep(button) {
  opacity: 1;
}

/* — section variant — */
/* Measured off the prototype: 14px radius, 20px between cards. The band inset
   is the --detail-card-head-padding token, tighter than the prototype's so the
   icon tile sets its height. Border colour matches the flat card; the hairline
   under the band and above the footer is one step softer. */
/* .is-padded restated: the flat card's padded rule is more specific than a
   lone variant class, and here the inset belongs to the body, not the card. */
.detail-card.detail-card--section.is-bordered,
.detail-card.detail-card--section.is-bordered.is-padded {
  margin-bottom: 20px;
  padding: 0;
  overflow: hidden;
  border: 1px solid var(--detail-border);
  border-radius: 14px;
  background: var(--page-background-color);
}

.detail-card__band {
  padding: var(--detail-card-head-padding);
  border-bottom: 1px solid var(--detail-border-soft);
  background: var(--detail-card-head-bg);
}

/* banded=false: same inset, no wash and no rule under it. */
.detail-card__band.is-plain {
  border-bottom: 0;
  background: none;
}

.detail-card__foot {
  display: flex;
  justify-content: flex-end;
  padding: 20px;
  border-top: 1px solid var(--detail-border-soft);
  background: var(--detail-card-foot-bg);
}

/* — collapsible chrome — */
/* border-bottom-color restated WITH !important: general.less:244 sets
   `.ant-collapse-borderless > .ant-collapse-item:last-child { border-bottom:
   1px solid var(--border-color) !important }` app-wide, which beat the
   shorthand here regardless of specificity — the card's bottom edge came out a
   different grey (#E3E8F2) from its other three sides (#DFE5ED). That global
   rule serves ~18 other collapse consumers, so it is overridden here rather
   than removed. */
.detail-card--collapsible.is-bordered :deep(.ant-collapse-item) {
  overflow: hidden;
  border: 1px solid var(--detail-border);
  border-bottom-color: var(--detail-border) !important;
  border-radius: 10px;
  background: var(--widget-background, var(--page-background-color));
}

.detail-card--collapsible :deep(.ant-collapse-header) {
  /* Without this the chevron floats above a two-line title block instead of
     centring against it. */
  align-items: center;
  padding: 16px !important;
  /* Ant leaves the header at the app's 14px body size. Every glyph in the row
     is FontAwesome, which sizes as an em multiple of its parent, so the leading
     card icon came out 17.5px here against the 16.25px of the Ticket Properties
     panel — whose own header (.sidebar-v2-panel-collapse, detail-v2-sidebar-panel.less)
     does set this. The title span already hardcodes --text-body, so only the
     icons drifted. */
  font-size: var(--text-body);
}

.detail-card--collapsible.is-dense :deep(.ant-collapse-header) {
  padding: 12px 16px !important;
}

/* --neutral-lightest (#ecf1f9) reads as a distinctly blue band against the
   card's white fill; the reference only lifts the header a shade. */
.detail-card--collapsible :deep(.ant-collapse-header:hover) {
  background: var(--detail-surface);
}

/* Separator under the header. The content's own 8px corner radius is left
   alone — the item clips to its 10px radius via overflow:hidden, so that inner
   curve never paints. */
.detail-card--collapsible.is-divided :deep(.ant-collapse-content) {
  border-top: 1px solid var(--detail-border);
}

.detail-card--collapsible.is-padded :deep(.ant-collapse-content-box) {
  padding: 6px 16px 16px !important;
}

.detail-card--collapsible:not(.is-padded) :deep(.ant-collapse-content-box) {
  padding: 0 !important;
}

/* Expand chevron is styled once for all sidebar accordions in
   detail-v2-sidebar-panel.less (.detail-card--collapsible shares that rule). */
</style>
