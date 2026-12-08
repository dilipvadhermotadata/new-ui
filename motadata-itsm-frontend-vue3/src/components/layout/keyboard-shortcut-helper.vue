<template>
  <MTooltip placement="top">
    <template v-slot:trigger>
      <MButton
        :class="buttonClass || 'text-neutral-light admin-page-link'"
        variant="transparent"
        :aria-label="t('shortcutHelpers.view_available')"
        data-shortcut-trigger
        @click="openHelp"
      >
        <template #icon>
          <MIcon name="keyboard" size="lg" />
        </template>
      </MButton>
    </template>
    {{ t('shortcutHelpers.keyboard_shortcuts') }}
  </MTooltip>
</template>

<script setup>
import { onMounted, onBeforeUnmount } from 'vue'
import emitter from '@utils/emitter'
import { useI18n } from '@/composables/useI18n'
import { shortcutManager } from '@/composables/keyboard/shortcut-manager'
import { openShortcutHelp } from '@/composables/keyboard/shortcuts.js'

// Trigger only — the list renders in ShortcutsPopover, mounted once in
// FlotoShortcutHandler.
defineOptions({
  name: 'KeyboardShortcutHelper',
})

const props = defineProps({
  // In-page triggers show the page's own scopes; the header shows the app list.
  scopedHelp: { type: Boolean, default: false },
  // Rails pass their icon-button class so the trigger matches the panel icons beside it.
  buttonClass: { type: String, default: '' },
})

const { t } = useI18n()

const openHelp = (event) => {
  // 'app' is never mixed in — it carries the global enable switch and the
  // whole SHORTCUT_MAP list, not what an in-page trigger asks for.
  const scoped = props.scopedHelp
    ? shortcutManager.activeScopes().filter((name) => name !== 'app')
    : []
  openShortcutHelp(event, { scopes: scoped.length ? scoped : ['app'] })
}

// Alt+F1 (SHORTCUT_MAP's view_available command) lands here.
const handleShowShortcutHelp = () => openHelp()

onMounted(() => emitter.on('show_shortcut_help', handleShowShortcutHelp))
onBeforeUnmount(() => emitter.off('show_shortcut_help', handleShowShortcutHelp))
</script>
