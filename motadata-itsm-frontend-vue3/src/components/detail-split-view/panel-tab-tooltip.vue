<template>
  <div class="dsv-tt">
    <div class="flex items-center gap-2">
      <span
        v-if="isApprovalPanel(panel)"
        class="dsv-tt-approval inline-flex shrink-0 items-center gap-1 rounded-sm px-1.5 py-0.5 uppercase bg-[var(--grid-header-hover-bg)] text-[var(--detail-text-secondary)] text-[length:var(--text-caption)] font-semibold tracking-[0.02em]"
      >
        <MIcon :name="APPROVAL_PANEL_ICON" size="sm" />
        {{ t('approval') }}
      </span>
      <!-- A report is named, not numbered: with no subject the name IS the title,
           so it reads as one rather than as an id pill (the tab does the same). -->
      <span v-if="panel.name && panel.subject" class="dsv-tt-id">{{ panel.name }}</span>
      <span v-if="title" class="dsv-tt-subject min-w-0 flex-1 truncate">{{ title }}</span>
      <!-- The panel is a working set; the link is the way out to the record's
           own page without losing the other open tabs. -->
      <MTooltip v-if="to" :title="t('open_in_new_tab')" placement="top">
        <template #trigger>
          <FlotoLink
            :to="to"
            target="_blank"
            class="dsv-tt-link ml-auto inline-flex size-5 shrink-0 items-center justify-center rounded transition-colors"
            @click.stop
          >
            <MIcon name="lucide-external-link" size="xs" />
          </FlotoLink>
        </template>
      </MTooltip>
    </div>
    <div
      v-if="note"
      class="dsv-tt-note mt-1.5 flex items-center gap-1.5 font-medium"
      :style="{ color: note.color }"
    >
      <FlotoDot :bg="note.color" />
      <span>{{ note.label }}</span>
    </div>
    <div
      v-if="entries.length"
      class="dsv-tt-meta flex flex-wrap items-center gap-y-1 gap-x-3 mt-1.5"
    >
      <span
        v-for="entry in entries"
        :key="entry.key"
        class="dsv-tt-meta-item inline-flex min-w-0 items-center gap-1"
      >
        <MIcon v-if="entry.user" name="lucide-user" size="xs" />
        <FlotoDot v-else-if="entry.color" :bg="entry.color" />
        <span v-if="entry.prefix" class="dsv-tt-label shrink-0">{{ entry.prefix }}</span>
        <span class="dsv-tt-value truncate">{{ entry.label }}</span>
      </span>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { isApprovalPanel, APPROVAL_PANEL_ICON } from '@/composables/useOpenPanels'

defineOptions({ name: 'PanelTabTooltip' })

const props = defineProps({
  /** An entry of useOpenPanels' openPanels — see its shape note for `meta`. */
  panel: { type: Object, required: true },
  /** The record's full-page route; omitted when the panel has none to offer. */
  to: { type: Object, default: undefined },
})

const { t } = useI18n()

// Everything here is already resolved display text (see usePanelTabInfo): this
// card is shared by every module the split view can open, so it must not reach
// into any one module's stores to look a label or a colour up.
const entries = computed(() =>
  (props.panel.meta?.entries || []).filter((entry) => entry && entry.label)
)
const title = computed(() => props.panel.subject || props.panel.name || null)
const note = computed(() => (props.panel.meta?.note?.label ? props.panel.meta.note : null))
</script>

<style scoped>
/* Layout is Tailwind in the template (spacing only — every utility used maps to
   `--spacing: .25rem`, so the pixels are the ones this card already had).

   Type is NOT: this project redefines Tailwind's scale in style.css, where
   `--text-xs` is .6rem, so `text-xs` would render 9.6px where the card wants 12.
   The px values below are the card's own scale and stay literal.

   Same colours as the global .resource-name-pill — primary on a 12% tint of
   itself — so the id chip reads identically in the listing, the detail header
   and here. That global is not reused directly because it also carries a
   margin-right and a larger, lighter type size. */
.dsv-tt-id {
  flex-shrink: 0;
  padding: 2px 6px;
  border-radius: 4px;
  background: var(--primary-faded-bg);
  color: var(--primary);
  font-size: var(--text-caption);
  font-weight: 600;
  letter-spacing: 0.02em;
}

.dsv-tt-subject {
  color: var(--detail-text);
  font-size: var(--text-sm);
  font-weight: 500;
  line-height: 16px;
}

/* Colour states on a RouterLink: the global anchor rules win over layered
   utilities, so both rest and hover are pinned here. */
.dsv-tt-link,
.dsv-tt-link:focus {
  color: var(--detail-text-faint);
}

.dsv-tt-link:hover {
  background: var(--primary-faded-bg);
  color: var(--primary);
}

.dsv-tt-note,
.dsv-tt-meta {
  font-size: var(--text-caption);
}

.dsv-tt-meta {
  color: var(--detail-text-secondary);
}

/* Colours in CSS, not utilities: an un-layered `span { color: inherit }`
   outranks Tailwind's text-colour classes here. Every value reads dark and
   medium; a label is the faint word before it. */
.dsv-tt-label {
  color: var(--detail-text-faint);
}

.dsv-tt-value {
  font-weight: 500;
  color: var(--detail-text);
}
</style>
