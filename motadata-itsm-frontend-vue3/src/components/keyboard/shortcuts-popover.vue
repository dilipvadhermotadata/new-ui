<template>
  <MPopover
    :open="open"
    trigger="click"
    placement="bottomLeft"
    overlay-class-name="kb-pop-overlay"
    :overlay-style="OVERLAY_STYLE"
    @update:open="onOpenChange"
  >
    <!-- Opened programmatically (Shift+?), so there is no natural anchor:
         the trigger is an invisible fixed point. -->
    <template #trigger>
      <span class="fixed w-px h-px pointer-events-none opacity-0" :style="anchorStyle" />
    </template>

    <template #content>
      <div class="w-80 px-0.5 py-1">
        <div
          class="flex items-center gap-2 pb-2.5 border-b border-[color:var(--border-color)] text-[color:var(--page-text-color)]"
        >
          <MIcon name="keyboard" size="sm" />
          <span class="flex-1 text-[length:var(--text-body)] font-semibold">
            {{ t('shortcutHelpers.keyboard_shortcuts') }}
          </span>
          <MIcon
            name="times"
            size="sm"
            class="cursor-pointer text-[color:var(--neutral-regular)]"
            @click="open = false"
          />
        </div>

        <div
          v-if="showEnable"
          class="flex items-center justify-between gap-2 mt-2.5 px-2.5 py-2 border border-[color:var(--border-color)] rounded bg-[var(--detail-surface)] text-[length:var(--text-body)] font-medium text-[color:var(--page-text-color)]"
        >
          <span>{{ t('enable') }}</span>
          <MSwitch size="small" :checked="shortcutEnabled" @change="toggleShortcuts" />
        </div>

        <!-- Only the list scrolls: the title, Enable switch and footer stay put. -->
        <FlotoScrollView class="max-h-[min(340px,calc(100vh-300px))]">
          <div class="pr-2.5">
            <template v-for="section in sections" :key="section.id">
              <div
                class="text-caption detail-text-muted mt-3 mb-1 font-semibold tracking-[0.04em] uppercase"
              >
                {{ t(`shortcutHelpers.${section.id}`) }}
              </div>
              <div
                v-for="b in section.items"
                :key="b.keys"
                class="flex items-center justify-between gap-3 py-1"
              >
                <span class="flex items-center flex-wrap gap-0.75">
                  <template v-for="(combo, ci) in b.display || [b.keys]" :key="combo">
                    <span v-if="ci" class="text-caption detail-text-muted">/</span>
                    <!-- 'c r' sequences render as C then R -->
                    <template
                      v-for="(step, si) in String(combo).split(' ')"
                      :key="`${combo}-${si}`"
                    >
                      <span v-if="si" class="text-caption detail-text-muted">{{ t('then') }}</span>
                      <template v-for="(chip, i) in formatCombo(step)" :key="`${step}-${i}`">
                        <span v-if="i" class="text-caption detail-text-muted">+</span>
                        <kbd
                          class="font-[inherit] min-w-5 px-1.5 py-px border border-b-2 border-[color:var(--border-color)] rounded bg-[var(--detail-surface)] text-[length:var(--text-caption)] text-center text-[color:var(--page-text-color)]"
                        >
                          {{ chip }}
                        </kbd>
                      </template>
                    </template>
                  </template>
                </span>
                <span class="text-caption detail-text-muted text-right">{{ labelOf(b) }}</span>
              </div>
            </template>
          </div>
        </FlotoScrollView>

        <div
          class="text-caption detail-text-muted mt-1 pt-2.5 border-t border-[color:var(--border-color)]"
        >
          {{ t('shortcutHelpers.shortcuts_disabled_while_typing') }}
        </div>
      </div>
    </template>
  </MPopover>
</template>

<script setup>
import { computed, onBeforeUnmount, ref } from 'vue'
import emitter from '@utils/emitter'
import { useI18n } from '@/composables/useI18n'
import { usePreferenceComputed, usePreferenceMethods } from '@state/preference/helpers'
import { formatCombo } from '@/composables/keyboard/keys.js'
import { shortcutManager } from '@/composables/keyboard/shortcut-manager.js'
import { SECTION_ORDER } from '@/composables/keyboard/shortcuts.js'
import { isTicketDetailActive } from '@/composables/keyboard/useDetailShortcuts.js'

defineOptions({ name: 'ShortcutsPopover' })

const props = defineProps({
  // From SHORTCUT_MAP via Mousetrap, not this engine's registry — the host
  // passes them in already permission-filtered.
  appBindings: { type: Array, default: () => [] },
})

// Scopes ask for the popover over the emitter, so the host only renders it.
const open = ref(false)
const scopes = ref([])
const position = ref(null)

// One click on the trigger fires the outside-click close and then the toggle
// below, which reopened it instantly — ignore a request right after a close.
const REOPEN_GUARD_MS = 300
let closedAt = 0
const onOpenChange = (value) => {
  if (!value) closedAt = Date.now()
  open.value = value
}

// Shift+? has no click to anchor to. Last visible match wins: the graph's own
// button renders after the header/sidebar ones.
const anchorFromTrigger = () => {
  const buttons = [...document.querySelectorAll('[data-shortcut-trigger]')].filter(
    (el) => el.offsetParent
  )
  const rect = buttons[buttons.length - 1]?.getBoundingClientRect()
  return rect ? { x: rect.left, y: rect.bottom + 8 } : null
}

const onShow = ({ scopes: next = [], position: at = null } = {}) => {
  if (Date.now() - closedAt < REOPEN_GUARD_MS) return
  scopes.value = next
  position.value = at || anchorFromTrigger()
  open.value = !open.value
}
emitter.on('show_shortcut_popover', onShow)
onBeforeUnmount(() => emitter.off('show_shortcut_popover', onShow))

const OVERLAY_STYLE = { zIndex: 2100 }

const { t } = useI18n()
const { shortcutEnabled } = usePreferenceComputed()
const { updatePreference } = usePreferenceMethods()
// Same persistence path the old modal's switch used.
const toggleShortcuts = () => updatePreference({ shortcutEnabled: !shortcutEnabled.value })

// The global on/off switch belongs to the app-wide list (main header) only.
const showEnable = computed(() => scopes.value.includes('app'))

const labelOf = (b) => {
  if (typeof b.label === 'function') return b.label()
  // Scoped bindings carry bare keys; the copy lives under shortcutHelpers.
  return b.label || t(`shortcutHelpers.${b.labelKey}`)
}

const anchorStyle = computed(() =>
  position.value
    ? { left: `${position.value.x}px`, top: `${position.value.y}px` }
    : { top: '64px', right: '24px' }
)

const sections = computed(() => {
  // Rebuilt on every open: some availability tests read non-reactive sources
  // (mitt's handler map), so Vue cannot invalidate this on its own.
  if (!open.value) return []
  const bindings = scopes.value.flatMap((s) => {
    if (s === 'app') return props.appBindings
    const own = shortcutManager.list(s)
    // The handler refuses to dispatch the legacy ticket keys elsewhere, so on
    // an asset/CMDB detail they would advertise keys that do nothing.
    if (!isTicketDetailActive()) return own
    const legacy = props.appBindings.filter((b) => b.groups?.includes('detail-page'))
    return [...own, ...legacy]
  })
  // Stacked scopes share keys (every scope carries Shift+?); the highest
  // priority one answers, so list each combo once.
  const seen = new Set()
  const rows = bindings.filter((b) => {
    if (b.hideInHelp || seen.has(b.keys)) return false
    seen.add(b.keys)
    return true
  })
  return SECTION_ORDER.map((id) => ({
    id,
    items: rows.filter((b) => b.section === id),
  })).filter((s) => s.items.length)
})
</script>
