<template>
  <DashboardTile
    class="db-tile-note"
    :class="{ 'db-tile-note-bare': bare || note.variant === 'header' }"
    :tile-id="dashlet.i"
    :title="note.name || t('free_text')"
    :fullscreen-title="t('free_text')"
    :draggable="!disabled"
    :remove-message="__t('remove_from_dashboard', { item: t('free_text') })"
    :can-edit="!disabled"
    :can-remove="!disabled && dashboardCanManage"
    @edit="showForm"
    @remove="$emit('remove')"
  >
    <!-- the note is its own title; the header only carries the menu -->
    <template #title><span /></template>
    <div class="flex flex-1 min-h-0 overflow-auto text-sm text-[var(--neutral-regular)]">
      <FreeTextContent :note="note" />
    </div>
  </DashboardTile>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import DashboardTile from '../dashboard-tile.vue'
import FreeTextContent from './free-text-content.vue'

defineOptions({ name: 'FreeTextView' })

const props = defineProps({
  dashlet: { type: Object, required: true },
  disabled: { type: Boolean, default: false },
  dashboardCanManage: { type: Boolean, default: true },
})

const emit = defineEmits(['remove', 'edit'])

const { t, __t } = useI18n()

const note = computed(() => props.dashlet)

// the editor's background colour is an inline span colour; transparent comes out as #00000000
const TRANSPARENT_BG =
  /(?:background(?:-color)?\s*:|data-color=")\s*(?:transparent|rgba?\([^)]*,\s*0\s*\)|#(?:[0-9a-f]{6}|[0-9a-f]{3})00?(?![0-9a-f]))/i
const bare = computed(() => TRANSPARENT_BG.test(note.value.content || ''))

const showForm = () => emit('edit', { item: { ...note.value, canEdit: !props.disabled } })
</script>
