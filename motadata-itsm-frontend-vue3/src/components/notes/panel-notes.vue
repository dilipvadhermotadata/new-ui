<template>
  <FlotoCrudContainer
    ref="listRef"
    class="apv2-notes"
    scrollable
    :use-padding="false"
    :fetch-fn="fetchData"
    :create-fn="createData"
    :update-fn="updateData"
    :delete-fn="deleteData"
    message-size="small"
  >
    <template #list-items="{ items, edit, remove }">
      <div class="sidebar-v2-panel-stack">
        <div v-for="item in items" :key="item.id" class="apv2-note-card">
          <div class="apv2-note-head">
            <FlotoUserDrawer
              show-avatar
              :size="24"
              :user-id="item.createdBy"
              :trigger-class="{ 'apv2-note-user': true }"
            />
            <span class="apv2-note-time">{{ datetime(item.createdAt, undefined, true) }}</span>
            <span v-if="!disabled" class="apv2-note-actions">
              <MTooltip>
                <template #trigger>
                  <MButton
                    variant="transparent"
                    :shadow="false"
                    class="apv2-note-action"
                    :aria-label="t('edit')"
                    @click="edit(item)"
                  >
                    <MIcon name="lucide-square-pen" size="md" />
                  </MButton>
                </template>
                {{ t('edit') }}
              </MTooltip>
              <FlotoDeleteBtn
                only-icon
                size="lg"
                :message="t('confirm_remove_item', { item: tc('note') })"
                @confirm="remove(item)"
              />
            </span>
          </div>
          <div class="apv2-note-title">{{ item.name }}</div>
          <FlotoReadMore :height="NOTE_BODY_LINES * NOTE_LINE_HEIGHT" class="apv2-note-body">
            {{ item.description }}
          </FlotoReadMore>
        </div>
      </div>
    </template>

    <template #no-data>
      <DetailEmptyState
        icon="lucide-sticky-note"
        :title="t('no_notes_yet')"
        :subtitle="t('no_notes_yet_subtitle')"
      />
    </template>

    <template #form-header="{ item }">{{ t(item.id ? 'edit_note' : 'add_note') }}</template>
    <template #form-items="{ item }"><NoteForm :form-data="item" /></template>
    <template #form-actions="{ submit, cancel, item, processing }">
      <MButton :loading="processing" @click="submit">{{ t(item.id ? 'update' : 'add') }}</MButton>
      <MButton variant="default" class="ml-2" @click="cancel">{{ t('cancel') }}</MButton>
    </template>
  </FlotoCrudContainer>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import NoteForm from './note-form.vue'
import { getNoteApi, createNoteApi, updateNoteApi, deleteNoteApi } from './api'
import datetime from '@/filters/datetime'
import DetailEmptyState from '@/components/detail-empty-state/detail-empty-state.vue'

defineOptions({ name: 'PanelNotes' })

const props = defineProps({
  resourceId: { type: [String, Number], required: true },
  moduleName: { type: String, required: true },
  disabled: { type: Boolean, default: false },
})

const { t, tc } = useI18n()

// Caps a long note at 5 lines; FlotoReadMore adds the read more/less toggle.
const NOTE_BODY_LINES = 5
const NOTE_LINE_HEIGHT = 21

const listRef = ref(null)

function fetchData(limit, offset) {
  return getNoteApi(props.moduleName, props.resourceId, limit, offset)
}
function createData(data) {
  return createNoteApi(props.moduleName, props.resourceId, { ...data })
}
function updateData(data) {
  return updateNoteApi(props.moduleName, props.resourceId, data)
}
function deleteData(data) {
  return deleteNoteApi(props.moduleName, props.resourceId, data)
}

// The add button lives in the shared sidebar header (index.vue) next to the
// panel title, so the create form has to be reachable from outside.
defineExpose({ openCreateForm: () => listRef.value?.showCreateForm() })
</script>

<style scoped>
/* Every value below is the prototype's own: card `bg-[#FFFBEB] rounded-[10px]
   p-3`, rows at 12/11/13px, all text --detail-text except the timestamp. */
.apv2-notes {
  height: 100%;
}

/* Inset and card-to-card rhythm come from .sidebar-v2-panel-stack, so notes line
   up with every other panel the rail switches to. */
.apv2-note-card {
  padding: 12px;
  background: var(--detail-note-bg);
  border-radius: var(--sv2-card-radius);
}

.apv2-note-head {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 6px;
}

.apv2-note-head :deep(.apv2-note-user) {
  overflow: hidden;
  font-size: var(--text-sm);
  font-weight: 500;
  color: var(--detail-text);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.apv2-note-time {
  flex-shrink: 0;
  margin-left: auto;
  font-size: var(--text-caption);
  color: var(--detail-text-faint);
}

/* Collapsed to zero width at rest so the timestamp sits flush right; growing it
   on hover is what slides the timestamp left as the icons fade in. */
.apv2-note-actions {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  max-width: 0;
  overflow: hidden;
  opacity: 0;
  pointer-events: none;
  transition:
    max-width 0.2s ease,
    opacity 0.2s ease;
}
.apv2-note-card:hover .apv2-note-actions {
  max-width: 60px;
  opacity: 1;
  pointer-events: auto;
}

/* class="…-action" lands on MButton's own root (.ant-btn); variant="transparent"
   forces its own background/height with !important, so match that here. */
.apv2-note-action {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 24px !important;
  height: 24px !important;
  padding: 0;
  color: var(--detail-text-muted) !important;
  border: none !important;
  box-shadow: none;
}
/* FlotoDeleteBtn ships a red trash icon on a neutral chip — greyed here to match
   the edit icon, and it only turns red on hover. */
.apv2-note-actions :deep(.delete-button .ant-btn) {
  width: 24px !important;
  height: 24px !important;
  background: transparent !important;
  border: none !important;
  box-shadow: none;
}
.apv2-note-actions :deep(.delete-button .text-secondary-red) {
  color: var(--detail-text-muted);
  transition: color 0.15s;
}
.apv2-note-actions :deep(.delete-button:hover .text-secondary-red) {
  color: var(--secondary-red);
}

.apv2-note-action:hover {
  color: var(--primary-alt) !important;
}

.apv2-note-title {
  margin-bottom: 2px;
  font-size: var(--text-body);
  font-weight: 600;
  color: var(--detail-text);
  word-break: break-word;
}

/* line-height must match NOTE_LINE_HEIGHT — FlotoReadMore clamps in pixels, so a
   mismatch clips mid-line. */
.apv2-note-body {
  font-size: var(--text-body);
  line-height: 21px;
  color: var(--detail-text);
  white-space: pre-wrap;
  word-break: break-word;
}

.apv2-note-body :deep(a) {
  font-size: var(--text-body);
}
</style>
