<template>
  <MTooltip>
    <template #trigger>
      <MButton
        variant="transparent"
        :shadow="false"
        class="icon-button"
        data-shortcut-trigger
        @click="openHelp"
      >
        <MIcon name="keyboard" size="md" />
      </MButton>
    </template>
    {{ t('shortcutHelpers.keyboard_shortcuts') }}
  </MTooltip>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'
import { openShortcutHelp } from '@/composables/keyboard/shortcuts.js'
import { helpScopesFor } from './use-graph-shortcuts.js'

defineOptions({ name: 'GraphHelpButton' })

const props = defineProps({
  scope: { type: String, required: true },
})

const { t } = useI18n()

const openHelp = (event) => openShortcutHelp(event, { scopes: helpScopesFor(props.scope) })
</script>
