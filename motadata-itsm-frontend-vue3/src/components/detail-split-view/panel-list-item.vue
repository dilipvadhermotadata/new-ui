<template>
  <button
    type="button"
    class="dsv-item flex w-full items-center gap-2 px-3 text-left transition-colors"
    :class="[dense ? 'py-1.5' : 'py-2', { 'dsv-item--active': active }]"
    @click="emit('select')"
  >
    <MIcon
      v-if="isApprovalPanel(panel)"
      :name="APPROVAL_PANEL_ICON"
      size="sm"
      class="dsv-item-approval shrink-0"
      :aria-label="t('approval')"
    />
    <span
      class="dsv-item-id shrink-0 whitespace-nowrap"
      :class="pill ? 'dsv-item-id--pill rounded px-1.5 py-0.5' : ''"
    >
      {{ panel.name || `${panel.moduleName?.toUpperCase()}-${panel.id}` }}
    </span>
    <!-- Truncated at the menu's cap, so the hover carries the full subject. The
         tooltip renders inside the popover: appended to body it would read as
         leaving a hover-opened one. -->
    <MTooltip placement="top" :mouse-enter-delay="0.4" :get-popup-container="popupContainer">
      <template #trigger>
        <span class="dsv-item-subject min-w-0 flex-1 truncate">{{ panel.subject }}</span>
      </template>
      {{ panel.subject }}
    </MTooltip>
    <span
      v-if="closable"
      class="dsv-item-close shrink-0 rounded p-0.5 transition-opacity"
      @click.stop="emit('close')"
    >
      <MIcon name="lucide-x" size="sm" />
    </span>
  </button>
</template>

<script setup>
// One open record in a list of them: the "More (n)" menu and the minimized
// rail's "Open items" popover. Same row, two id treatments (plain / pill).
// No comment above the root <button>: it would make the template a fragment.
import { useI18n } from '@/composables/useI18n'
import { isApprovalPanel, APPROVAL_PANEL_ICON } from '@/composables/useOpenPanels'

defineOptions({ name: 'PanelListItem' })

defineProps({
  /** An entry of useOpenPanels' openPanels. */
  panel: { type: Object, required: true },
  active: { type: Boolean, default: false },
  pill: { type: Boolean, default: false },
  closable: { type: Boolean, default: false },
  dense: { type: Boolean, default: false },
})

const emit = defineEmits(['select', 'close'])
const { t } = useI18n()

const popupContainer = (el) => el.closest('.ant-popover-inner') || document.body
</script>

<style scoped>
/* Reference row type: --text-sm id and subject, --text-caption pill, on an
   18px line (the row's 34px comes from that plus 8px padding). Weight in CSS:
   the Tailwind weight utilities lose to un-layered globals here. */
.dsv-item {
  border: none;
  background: transparent;
  cursor: pointer;
  line-height: 18px;
}

.dsv-item:hover {
  background: var(--grid-header-hover-bg);
}

.dsv-item--active {
  background: var(--primary-faded-bg);
}

.dsv-item-id {
  font-size: var(--text-sm);
  font-weight: 600;
  color: var(--detail-text-secondary);
}

.dsv-item-approval {
  color: var(--detail-text-secondary);
}

.dsv-item--active .dsv-item-approval,
.dsv-item--active .dsv-item-id {
  color: var(--primary);
}

.dsv-item-id--pill {
  font-size: var(--text-caption);
  color: var(--primary);
  background: var(--primary-faded-bg);
}

.dsv-item--active .dsv-item-id--pill {
  background: var(--page-background-color);
}

.dsv-item-subject {
  font-size: var(--text-sm);
  color: var(--detail-text);
}

.dsv-item--active .dsv-item-subject {
  font-weight: 500;
  color: var(--primary);
}

/* Revealed on row hover, as the reference does. Plain CSS: Tailwind's named
   group variant is not generated in this build. */
.dsv-item-close {
  display: inline-flex;
  align-items: center;
  /* The 14px glyph alone sets the box; an inherited line box made it 26px. */
  line-height: 1;
  opacity: 0;
  color: var(--detail-text-secondary);
}

.dsv-item:hover .dsv-item-close {
  opacity: 1;
}

.dsv-item-close:hover {
  background: var(--border-color);
}
</style>
