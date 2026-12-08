<template>
  <!-- Footer — no rule above it: the reference keeps this area open, and the
       legend card below already separates it from the last section. -->
  <div class="mt-3 shrink-0 px-3 pb-3">
    <!-- Counts what actually renders, not the saved order: a panel whose other
         sections are all empty has nothing to reorder against. -->
    <!-- The class falls through onto MButton's own root (.ant-btn) — same node,
         not a wrapper — so the resets need `!` to outrank the variant's more
         specific selectors. -->
    <MButton
      v-if="visibleCount > 1"
      variant="link"
      size="sm"
      class="pp-customize-btn flex! inline-flex h-auto! items-center border-none! bg-none! px-0! py-0.5! text-[length:var(--text-caption)]! text-[var(--detail-text)]! shadow-none! hover:underline"
      @click="openCustomizeModal"
    >
      <MIcon name="lucide-settings" size="sm" />
      {{ t('customize_layout') }}
    </MButton>

    <!-- Legend for the field tools this panel offers, as in the reference. -->
    <!-- Tinted card, no border — the reference separates it from the sections
         with fill alone. Painted from the detail surface scale (--detail-*),
         which already restates the reference's own values for dark mode. -->
    <div
      v-if="hints.length"
      class="pp-legend mt-3 space-y-2.5 rounded-[var(--sv2-card-radius)] bg-[var(--detail-surface)] px-4 py-3 text-[length:var(--text-caption)] text-[var(--detail-text-muted)]"
    >
      <div v-for="hint in hints" :key="hint.term" class="flex items-start gap-2">
        <MIcon :name="hint.icon" size="xs" class="mt-0.5 shrink-0" />
        <div>
          <span class="font-medium">{{ hint.term }}</span> — {{ hint.text }}
        </div>
      </div>
    </div>

    <!-- Customize Layout Modal -->
    <MModal
      :open="customizeModalOpen"
      :closable="true"
      :width="400"
      overlay-class-name="pp-customize-modal"
      @cancel="customizeModalOpen = false"
    >
      <template #title>{{ t('customize_layout') }}</template>
      <p class="pp-customize-hint">
        {{ t('customize_layout_hint') }}
      </p>
      <div class="pp-customize-list flex flex-col">
        <div class="pp-customize-row pp-customize-row--fixed">
          <MIcon name="arrows" size="md" class="pp-customize-drag pp-customize-drag--disabled" />
          <MIcon name="lucide-pin" size="md" class="pp-customize-row-icon" />
          <span class="pp-customize-row-label">{{ t('pinned_fields') }}</span>
          <span class="pp-customize-fixed-tag">{{ t('fixed').toUpperCase() }}</span>
        </div>
        <SortableList
          :model-value="draftOrder"
          tag="div"
          handle=".pp-customize-drag"
          item-key-prop="key"
          @update="handleDraftOrderUpdate"
        >
          <template #item="{ item, index }">
            <div class="pp-customize-row">
              <MIcon name="arrows" size="md" class="pp-customize-drag" />
              <MIcon :name="sectionIcon(item.key)" size="md" class="pp-customize-row-icon" />
              <span class="pp-customize-row-label">{{ item.label }}</span>
              <div class="pp-customize-move-btns flex shrink-0 flex-row gap-1">
                <MButton
                  variant="transparent"
                  :shadow="false"
                  class="pp-customize-move-btn"
                  :disabled="index === 0"
                  @click="moveDraftSection(index, -1)"
                >
                  <MIcon name="lucide-chevron-up" size="xs" />
                </MButton>
                <MButton
                  variant="transparent"
                  :shadow="false"
                  class="pp-customize-move-btn"
                  :disabled="index === draftOrder.length - 1"
                  @click="moveDraftSection(index, 1)"
                >
                  <MIcon name="chevron-down" size="sm" />
                </MButton>
              </div>
            </div>
          </template>
        </SortableList>
      </div>
      <template #footer>
        <MButton variant="link" @click="resetDraftToDefault">{{ t('reset_to_default') }}</MButton>
        <MButton variant="primary" @click="saveCustomizeLayout">{{ t('save') }}</MButton>
      </template>
    </MModal>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import SortableList from '@/components/sortable/sortable-list.vue'

defineOptions({ name: 'PanelLayoutFooter' })

const props = defineProps({
  // Current section order, from useCustomizableLayout. The panel itself owns
  // that state — two instances of the composable on one storage key would drift.
  order: { type: Array, required: true },
  // Default order and the per-key icons; the reset button restores this list.
  sections: { type: Array, required: true },
  // Field tools this panel actually offers. Panels without a filter control
  // pass only pin and search, so the legend can't document a missing tool.
  hints: { type: Array, default: () => [] },
  // How many sections are on screen right now. `order` deliberately keeps the
  // empty ones so saving can't drop them out of the persisted order.
  visibleCount: { type: Number, required: true },
})

const emit = defineEmits(['save'])

const { t } = useI18n()

const customizeModalOpen = ref(false)

function sectionIcon(key) {
  return props.sections.find((s) => s.key === key)?.icon
}

// ── Customize Layout modal — edits a local draft, only committed on Save ──
const draftOrder = ref([])

function openCustomizeModal() {
  draftOrder.value = props.order.map((s) => ({ ...s }))
  customizeModalOpen.value = true
}

function handleDraftOrderUpdate({ items }) {
  draftOrder.value = items
}

function moveDraftSection(index, direction) {
  const newIndex = index + direction
  if (newIndex < 0 || newIndex >= draftOrder.value.length) return
  const items = [...draftOrder.value]
  const [moved] = items.splice(index, 1)
  items.splice(newIndex, 0, moved)
  draftOrder.value = items
}

function resetDraftToDefault() {
  draftOrder.value = props.sections.map((s) => ({ key: s.key, label: s.label }))
}

function saveCustomizeLayout() {
  emit('save', draftOrder.value)
  customizeModalOpen.value = false
}
</script>

<style scoped>
/* ── Customize Layout modal ── */
.pp-customize-hint {
  margin-bottom: 12px;
  font-size: var(--text-sm);
  color: var(--neutral-regular);
}

/* NOTE: margin (not the list's flex `gap`) is what actually spaces every row,
   including the ones rendered inside SortableList's own nested wrapper div —
   a flex `gap` on .pp-customize-list only separates its OWN direct children,
   and the draggable rows are one level deeper than that, so it never reached
   them. */
.pp-customize-row {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 44px;
  padding: 8px 12px;
  margin-bottom: 8px !important;
  border: 1px solid var(--border-color);
  border-radius: 8px;
  box-sizing: border-box;
}
.pp-customize-row:last-child {
  margin-bottom: 0;
}

/* Reads as disabled rather than selected: the tinted `--neutral-lighter` fill
   made the fixed row the most prominent one in the list, when it is the only
   row the user cannot act on. Near-white fill plus faded contents instead. */
.pp-customize-row--fixed {
  background: var(--detail-surface);
}
.pp-customize-row--fixed .pp-customize-row-icon,
.pp-customize-row--fixed .pp-customize-row-label,
.pp-customize-row--fixed .pp-customize-fixed-tag {
  color: var(--neutral-regular);
  opacity: 0.65;
}

.pp-customize-drag {
  cursor: move;
  color: var(--neutral-regular);
  flex-shrink: 0;
}
.pp-customize-drag--disabled {
  cursor: not-allowed;
  opacity: 0.4;
}

/* Active/reorderable rows get the darker, more prominent icon color; the
   fixed Pinned Fields row is deliberately muted to read as non-interactive
   (matches the reference prototype's active vs. fixed icon contrast). */
.pp-customize-row-icon {
  color: var(--page-text-color);
  flex-shrink: 0;
}

.pp-customize-row-label {
  flex: 1;
  min-width: 0;
  font-size: var(--text-body);
  font-weight: 500;
  color: var(--page-text-color);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.pp-customize-fixed-tag {
  flex-shrink: 0;
  font-size: var(--text-micro);
  font-weight: 700;
  letter-spacing: 0.03em;
  color: var(--neutral-regular);
}

/* NOTE: class="pp-customize-move-btn" falls through onto MButton's own root
   element (the rendered .ant-btn) — it is the SAME node, not a wrapper.
   Icon-only, faded by default; brightens on hover only when enabled; shows a
   not-allowed cursor (not the default pointer) when disabled. */
.pp-customize-move-btn {
  width: 20px;
  height: 20px;
  min-width: 20px;
  padding: 0;
  border: none;
  box-shadow: none;
  background: none;
  color: var(--neutral-regular);
  opacity: 0.55;
}
.pp-customize-move-btn:hover:not(:disabled) {
  opacity: 1;
  color: var(--primary);
  background: var(--neutral-lighter);
}
.pp-customize-move-btn:disabled,
.pp-customize-move-btn:disabled:hover {
  cursor: not-allowed;
  opacity: 0.3;
  background: none;
  color: var(--neutral-regular);
}

/* ── Footer ── */

/* Icon sizing is the one thing utilities can't express here: MIcon's `size`
   maps to a Font Awesome em-relative class (fa-xs = 0.75em), so against these
   11px hosts the glyphs land at ~8px. The reference draws them at flat pixel
   sizes, which needs a rule reaching the inner svg. */
.pp-legend :deep(svg) {
  font-size: var(--text-sm);
}
.pp-customize-btn :deep(svg) {
  font-size: var(--text-base);
}
</style>
