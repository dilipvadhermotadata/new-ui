<template>
  <FlotoContentLoader :loading="loading" skeleton="card-list">
    <div class="resolution-tab" :class="{ 'is-embedded': embedded }">
      <!-- Embedded (Problem's "Analysis & Resolution" Solution section) already
           has a section header above it, so the full-screen empty state would be
           a second title for the same thing — just the actions there. -->
      <div
        v-if="embedded && !hasAnyContent && !editing"
        class="rt-add-more mt-4 flex items-center gap-3"
      >
        <MButton
          v-for="action in pendingActions"
          :key="action.key"
          variant="outline"
          :disabled="disabled"
          @click="startEditing(action.key)"
        >
          <MIcon :name="action.icon" size="sm" />
          {{ action.label }}
        </MButton>
      </div>

      <!-- Empty only while nothing is saved AND no editor is open. -->
      <DetailEmptyState
        v-else-if="!hasAnyContent && !editing"
        icon="lucide-lightbulb"
        :title="emptyState.title"
        :subtitle="emptyState.subtitle"
      >
        <template #actions>
          <MButton
            v-for="action in pendingActions"
            :key="action.key"
            variant="outline"
            :disabled="disabled"
            @click="startEditing(action.key)"
          >
            <MIcon :name="action.icon" size="sm" />
            {{ action.label }}
          </MButton>
        </template>
      </DetailEmptyState>

      <div v-else class="rt-list">
        <!-- Saved entries render through the very same timeline row the
             conversation tab uses for these two work types — avatar rail,
             author, timeago, hover edit/delete. -->
        <template v-for="key in WORK_KEYS" :key="key">
          <ConversationItemV2
            v-if="isVisible(key) && editing !== key"
            :type="key"
            :disabled="disabled"
            :text="work[key]?.text"
            :created-at="work[key]?.createdAt"
            :attachments="work[key]?.fileAttachments || []"
            :owner="work[key]?.owner"
            :is-private="key === 'diagnosis'"
            :use-private-indicator="key === 'diagnosis'"
            :can-edit="!disabled"
            :can-delete="!disabled"
            :rich-box-rows="8"
            @edit="startEditing(key)"
            @delete="removeWork(key)"
          />

          <!-- Same editor as the conversation composer, so the toolbar, the
               accent border and the attachment handling are one implementation.
               Note the event: AddBox emits `update` (not `submit`) for the
               solution / diagnosis / conclusion types — see its handleSubmit. -->
          <div
            v-else-if="editing === key"
            :key="`${key}-editor`"
            :ref="setEditorEl"
            class="rt-editor"
          >
            <AddBox
              :processing="processing"
              :conversation-type="conversationTypes[key]"
              :resource="resource"
              :value="work[key]?.text"
              :file-attachments="work[key]?.fileAttachments || []"
              :module-name="moduleName"
              :rich-box-rows="8"
              @update="
                (payload, saveAndAddToKnowledge) => submitWork(key, payload, saveAndAddToKnowledge)
              "
              @remove="cancelEditing"
            >
              <template #editor-actions>
                <EditorHeader
                  :title="conversationTypes[key].name"
                  :fullscreen="fullscreen"
                  @toggle-fullscreen="toggleFullscreen"
                  @close="cancelEditing"
                />
              </template>
            </AddBox>
          </div>
        </template>

        <!-- Whichever entry is still missing stays one click away. -->
        <div
          v-if="pendingActions.length && !editing"
          class="rt-add-more mt-4 flex items-center gap-3"
        >
          <MButton
            v-for="action in pendingActions"
            :key="action.key"
            variant="outline"
            :disabled="disabled"
            @click="startEditing(action.key)"
          >
            <MIcon :name="action.icon" size="sm" />
            {{ action.label }}
          </MButton>
        </div>
      </div>
    </div>
  </FlotoContentLoader>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useAuthComputed } from '@/state/auth/helpers'
import constants from '@/constants'
import { getWorkApi, updateDiagnosisApi, updateSolutionApi } from '@/components/conversation/api'
import { ConversationType } from '@/components/conversation/conversation-types'
import ConversationItemV2 from '@/components/conversation/v2/conversation-item-v2.vue'
import AddBox from '@/components/conversation/conversation-add-box.vue'
import DetailEmptyState from '@/components/detail-empty-state/detail-empty-state.vue'
import EditorHeader from '@/components/editor-header/editor-header.vue'
import { useEditorFullscreen } from '@/composables/useEditorFullscreen'

defineOptions({
  name: 'ResolutionTab',
})

const props = defineProps({
  resourceId: { type: Number, required: true },
  moduleName: { type: String, required: true },
  resource: { type: Object, default: () => ({}) },
  disabled: { type: Boolean, default: false },
  // Rendered inside another tab's section rather than as a tab of its own:
  // drops the outer padding and the empty-state header.
  embedded: { type: Boolean, default: false },
})

// Saving a solution offers to turn it into a KB article — the parent detail
// owns that flow and needs the saved unit to seed the article with.
const emit = defineEmits(['solution-added'])

const { t } = useI18n()
const { isPortalLogin } = useAuthComputed()

const WORK_KEYS = ['diagnosis', 'solution']

const loading = ref(true)
const processing = ref(false)
const work = ref({ diagnosis: {}, solution: {} })
// Which entry has its editor open, if any. Only one at a time — opening
// Diagnosis must not also drop an empty Solution editor on screen.
const editing = ref(null)

// Same expand/collapse the conversation composer uses — it drives the rich
// editor's own fullscreen, so Esc exits and the header icon follows.
const {
  isFullscreen: fullscreen,
  elementRef: editorEl,
  toggle: toggleFullscreen,
  exitIfActive,
} = useEditorFullscreen()

// A plain `ref="editorEl"` inside `v-for` collects an array; only one editor is
// ever open, so bind the element directly.
const setEditorEl = (el) => {
  editorEl.value = el
}

const conversationTypes = computed(() => {
  const types = ConversationType()
  return { diagnosis: types.diagnosis, solution: types.solution }
})

// Matches the module scoping detail.vue's conversationHandler already uses:
// Request gets both, Problem gets Solution only.
const enabled = computed(() => ({
  diagnosis: props.moduleName === constants.REQUEST,
  solution: props.moduleName === constants.REQUEST || props.moduleName === constants.PROBLEM,
}))

// `text` can be markup that renders blank — a field filled then cleared leaves
// "<p></p>", which would otherwise count as content and suppress the empty state
// on a visibly empty tab.
const hasContent = (value) =>
  Boolean(
    (value?.text || '')
      .replace(/<[^>]*>/g, '')
      .replace(/&nbsp;/g, ' ')
      .trim()
  )

const isVisible = (key) => enabled.value[key] && hasContent(work.value[key])

const hasAnyContent = computed(() => WORK_KEYS.some((k) => isVisible(k)))

const ACTION_META = computed(() => ({
  diagnosis: { label: t('add_label', { label: t('diagnosis') }), icon: 'lucide-stethoscope' },
  solution: { label: t('add_label', { label: t('solution') }), icon: 'lucide-lightbulb' },
}))

// Problem never gets a Diagnosis, so naming one on its empty screen would offer
// something the tab cannot add.
const emptyState = computed(() =>
  enabled.value.diagnosis
    ? {
        title: t('no_diagnosis_or_solution_added'),
        subtitle: t('no_diagnosis_or_solution_subtitle', { module: t(props.moduleName) }),
      }
    : {
        title: t('no_solution_added'),
        subtitle: t('problem_solution_subtitle', { module: t(props.moduleName) }),
      }
)

const pendingActions = computed(() =>
  WORK_KEYS.filter((k) => enabled.value[k] && !isVisible(k)).map((k) => ({
    key: k,
    ...ACTION_META.value[k],
  }))
)

const startEditing = (key) => {
  editing.value = key
}

const cancelEditing = async () => {
  await exitIfActive()
  editing.value = null
}

const applyResponse = (response) => {
  work.value = { diagnosis: response.diagnosis, solution: response.solution }
}

const submitWork = async (key, payload, saveAndAddToKnowledge = false) => {
  if (processing.value) return
  processing.value = true
  try {
    const api = key === 'diagnosis' ? updateDiagnosisApi : updateSolutionApi
    const response = await api(props.moduleName, props.resourceId, payload)
    applyResponse(response)
    await exitIfActive()
    editing.value = null
    // Payload only when the user chose "Save & Add to Knowledge" — the parent
    // reads it as "seed a KB article after the resolve prompt", so a plain Save
    // must emit undefined or it redirects to Knowledge on its own.
    if (key === 'solution') {
      emit('solution-added', saveAndAddToKnowledge ? response.solution : undefined)
    }
  } finally {
    processing.value = false
  }
}

const removeWork = async (key) => {
  if (processing.value) return
  processing.value = true
  try {
    const api = key === 'diagnosis' ? updateDiagnosisApi : updateSolutionApi
    applyResponse(
      await api(props.moduleName, props.resourceId, { text: null, fileAttachments: [] })
    )
  } finally {
    processing.value = false
  }
}

onMounted(() => {
  getWorkApi(props.moduleName, props.resourceId, isPortalLogin.value)
    .then(applyResponse)
    .finally(() => {
      loading.value = false
    })
})
</script>

<style scoped>
/* A flex column, not a plain block: FlotoContentLoader's root already stretches
   to the tab body, and this was the link that dropped the height, leaving the
   empty state stacked at the top. */
.resolution-tab {
  display: flex;
  flex: 1 0 auto;
  flex-direction: column;
  min-height: 0;
  /* Horizontal inset comes from the shell's .detail-v2-tab-content gutter —
     restating 24px here stacked a second one only on this tab. */
  padding: 12px 0;
}

.resolution-tab.is-embedded {
  padding: 0;
}

.resolution-tab.is-embedded .rt-list {
  max-width: none;
  margin: 0;
}

.resolution-tab.is-embedded .rt-add-more {
  margin-top: 0;
}

/* Reference empty-state buttons: 42px tall, 10px/16px inset, 14px/20 w500.
   MButton's default is 30px / 4px 15px / 12.8px — too small to carry the weight
   of the only action on an empty screen. Radius stays the house 8px rather than
   the reference's 4px, matching the header buttons.
   !important on the type scale: `.ant-btn { font-size: 0.8rem !important }`
   (buttons.less) pins it to 12.8px otherwise. */
/* Full width on the same rail as the conversation tab — a centred 900px column
   pushed the avatars off it. */
.rt-list {
  width: 100%;
}

/* Same compose card as the conversation tab: 2px accent border, 10px radius,
   header band clipped to the corner. */
.rt-editor :deep(.box-container) {
  border: 2px solid var(--detail-accent) !important;
  border-radius: 10px !important;
  overflow: hidden;
  padding: 0 !important;
}

.rt-editor :deep(.ant-comment-avatar) {
  display: none !important;
}

.rt-editor :deep(.ant-comment-inner) {
  padding: 0 !important;
}

.rt-editor.is-fullscreen :deep(.box-container) {
  display: flex;
  flex-direction: column;
  height: 100%;
  background: var(--page-background-color);
}
</style>
