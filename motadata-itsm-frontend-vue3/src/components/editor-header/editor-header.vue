<template>
  <div class="editor-header">
    <span class="editor-header__title">{{ title }}</span>
    <div class="editor-header__actions flex items-center gap-2">
      <slot name="before-actions" />
      <MTooltip>
        <template #trigger>
          <MButton
            variant="transparent"
            :shadow="false"
            class="small-icon-button"
            :aria-label="fullscreen ? t('collapse') : t('expand')"
            @click="emit('toggle-fullscreen')"
          >
            <!-- The reference's own maximise/restore pair for this composer. -->
            <MIcon :name="fullscreen ? 'lucide-minimize2' : 'lucide-maximize2'" size="md" />
          </MButton>
        </template>
        {{ fullscreen ? t('collapse') : t('expand') }}
      </MTooltip>
      <MTooltip>
        <template #trigger>
          <MButton
            variant="transparent"
            :shadow="false"
            class="small-icon-button"
            :aria-label="t('cancel')"
            @click="emit('close')"
          >
            <MIcon name="lucide-x" size="md" />
          </MButton>
        </template>
        {{ t('cancel') }}
      </MTooltip>
    </div>
  </div>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'

defineOptions({
  name: 'EditorHeader',
})

defineProps({
  title: { type: String, default: undefined },
  fullscreen: { type: Boolean, default: false },
})

const emit = defineEmits(['toggle-fullscreen', 'close'])

const { t } = useI18n()
</script>

<style scoped>
/* Reference compose header: a tinted band across the top of the editor card —
   title left, expand then close right. --detail-surface, not --neutral-lightest:
   the latter is #ecf1f9, a blue-tinted band, where the reference draws a neutral
   #f9fafb. Both resolve to --neutral-dark in the dark theme. */
.editor-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  width: 100%;
  margin-bottom: 12px;
  padding: 12px 16px;
  border-bottom: 1px solid var(--detail-border);
  background: var(--detail-surface);
}

.editor-header__title {
  color: var(--detail-text);
  font-size: var(--text-base);
  font-weight: 600;
  line-height: 20px;
}
</style>
