<template>
  <FlotoScrollView class="panel-activity h-full" suppress-x>
    <div class="sidebar-v2-panel-stack">
      <!-- A form-rule Disable on the Work Log tab greys out every timer control
           and the history list's own add form (isWorklogDisabled). -->
      <WorkTrackerCard
        :resource="resource"
        :resource-id="resourceId"
        :module-name="moduleName"
        :disabled="isWorklogDisabled"
        :custom-rules="customRules"
      />

      <!-- TODO: Attachments card hidden on request; kept intact so it can be restored. -->
      <template v-if="false">
        <!-- The card always shows; a rule Hide or Disable only greys out its "+". -->
        <SidebarCard
          icon="lucide-paperclip"
          :title="tc('attachment', 2)"
          :count="allAttachments.length"
        >
          <!-- The "+" lives in the header (right of the count) as the reference
               does, and stays there while the card is collapsed — same as Work
               Tracker's. Ant shares one click handler across the whole header
               row, so it must stop its own click or uploading would also toggle
               the card. -->
          <template #header-extra>
            <span class="pa-attach-add" @click.stop>
              <!-- FlotoAttachment drops its trigger slot when disabled, so the
                   disabled "+" is rendered outside it. -->
              <FlotoAttachment
                v-if="!isAttachmentsAddDisabled"
                v-model="fileAttachmentsModel"
                :show-label="false"
              >
                <MTooltip placement="top">
                  <template #trigger>
                    <MButton
                      variant="default"
                      shape="circle"
                      :shadow="false"
                      class="!border-transparent !bg-[var(--primary)]"
                      :aria-label="t('add_attachment')"
                    >
                      <MIcon name="lucide-plus" class="text-inverse" size="md" />
                    </MButton>
                  </template>
                  {{ t('add_attachment') }}
                </MTooltip>
              </FlotoAttachment>
              <MButton
                v-else
                variant="default"
                shape="circle"
                :shadow="false"
                disabled
                class="!border-transparent !bg-[var(--primary)] opacity-50"
                :aria-label="t('add_attachment')"
              >
                <MIcon name="lucide-plus" class="text-inverse" size="md" />
              </MButton>
            </span>
          </template>

          <!-- Every attachment on the ticket merged into one list; only the
               resource-level ones have a writable handle on this screen. -->
          <div v-if="visibleAttachments.length" class="flex flex-col gap-1.5">
            <AttachmentChip
              v-for="file in visibleAttachments"
              :key="file.refFileName || file.realName"
              :file="file"
              previewable
              :uploaded-by="file.uploadedBy"
              :deletable="canRemoveAttachment(file)"
              @remove="removeAttachment"
            />
          </div>

          <MButton
            v-if="allAttachments.length > 4"
            variant="link"
            size="sm"
            class="sidebar-v2-show-toggle"
            @click="showAll = !showAll"
          >
            {{ showAll ? t('show_less') : t('show_all_count', { count: allAttachments.length }) }}
          </MButton>
        </SidebarCard>
      </template>
    </div>
  </FlotoScrollView>
</template>

<script setup>
import { ref, computed, onMounted, onActivated } from 'vue'
import WorkTrackerCard from '@/components/worklog/work-tracker-card.vue'
import AttachmentChip from '@/components/attachments/attachment-chip.vue'
import { getWorkApi, getConversationsApi } from '@/components/conversation/api'
import { transformAttachment } from '@/data/attachment'
import { useI18n } from '@/composables/useI18n'
import SidebarCard from './sidebar-card.vue'

defineOptions({ name: 'PanelActivity' })

const props = defineProps({
  resource: { type: Object, default: () => ({}) },
  resourceId: { type: Number, required: true },
  moduleName: { type: String, required: true },
  disabled: { type: Boolean, default: false },
  /** Form-rule Disable on the Work Log tab (`work_log`). */
  worklogDisabled: { type: Boolean, default: false },
  /** Form-rule Hide / Disable on the ticket's own `fileAttachments` field. */
  attachmentsHidden: { type: Boolean, default: false },
  attachmentsDisabled: { type: Boolean, default: false },
  /** Custom rules — `allowedWorklogAccess` scopes whose worklogs are visible. */
  customRules: { type: Object, default: () => ({}) },
})

const emit = defineEmits(['update:modelValue'])

const { t, tc } = useI18n()

const showAll = ref(false)

// Deliberately not OR'd with `disabled`: the Work Log tab was alwaysEditable,
// so only its form rule disables it — see worklogDisabled in SidebarV2.
const isWorklogDisabled = computed(() => props.worklogDisabled)
// A hidden field can't be added to either — only its own files, though:
// solution, diagnosis and conversation attachments are separate fields.
const isAttachmentsAddDisabled = computed(
  () => props.disabled || props.attachmentsDisabled || props.attachmentsHidden
)

// The "+" still attaches a file to the ticket itself, so FlotoAttachment stays
// bound to just the ticket's own attachments (its rendered list hidden — see
// the template); the merged read-only list below is the single display.
const fileAttachmentsModel = computed({
  get: () => props.resource.fileAttachments || [],
  set: (val) => emit('update:modelValue', { fileAttachments: val }),
})

// Attachments live all over a ticket — the form fields (resource), the
// solution / diagnosis, and every conversation & work entry. The reference's
// panel gathers them ALL into one list, so alongside the resource-level ones we
// fetch the conversation + work-unit attachments and merge, de-duped by
// refFileName. (A dedicated all-attachments endpoint is coming from the backend;
// swap it in for the two fetches in fetchSharedAttachments when it lands.)
const sharedAttachments = ref([])

// `sourceField` is what makes a row detachable — it names the resource field the
// file came from, so remove can write the shortened list back. Conversation and
// work-entry files have no such handle here and stay read-only.
const RESOURCE_ATTACHMENT_FIELDS = [
  'fileAttachments',
  'solutionFileAttachments',
  'diagnosisFileAttachments',
]

const allAttachments = computed(() => {
  const fields = props.attachmentsHidden
    ? RESOURCE_ATTACHMENT_FIELDS.filter((field) => field !== 'fileAttachments')
    : RESOURCE_ATTACHMENT_FIELDS
  const resourceLevel = fields.flatMap((field) =>
    (props.resource[field] || []).map((a) => ({ ...transformAttachment(a), sourceField: field }))
  )
  // These arrive raw from the two fetches — without transforming them their
  // download/preview handles are undefined and the row's actions dead.
  const shared = sharedAttachments.value.map((a) => transformAttachment(a))
  const seen = new Set()
  return [...resourceLevel, ...shared].filter((f) => {
    const key = f.refFileName || f.realName
    if (!key || seen.has(key)) return false
    seen.add(key)
    return true
  })
})

function canRemoveAttachment(file) {
  if (props.disabled || !file.sourceField) return false
  return !(file.sourceField === 'fileAttachments' && props.attachmentsDisabled)
}

function removeAttachment(file) {
  if (!file.sourceField) return
  const next = (props.resource[file.sourceField] || []).filter(
    (a) => a.refFileName !== file.refFileName
  )
  emit('update:modelValue', { [file.sourceField]: next })
}

// Read-only list, so show-first-4 is a plain array op — no DOM row-hiding needed.
const visibleAttachments = computed(() =>
  showAll.value ? allAttachments.value : allAttachments.value.slice(0, 4)
)

async function fetchSharedAttachments() {
  const collected = []
  try {
    const work = await getWorkApi(props.moduleName, props.resourceId)
    Object.values(work || {}).forEach((unit) => collected.push(...(unit.fileAttachments || [])))
  } catch (e) {
    // Best-effort: resource-level attachments still show if this fails.
  }
  try {
    const { items } = await getConversationsApi(props.moduleName, props.resourceId, {}, 1000, 0)
    ;(items || []).forEach((c) => collected.push(...(c.fileAttachments || [])))
  } catch (e) {
    // Best-effort.
  }
  sharedAttachments.value = collected
}

onMounted(fetchSharedAttachments)
onActivated(fetchSharedAttachments)
</script>

<style scoped>
/* FlotoAttachment is here only for its upload ("+") trigger — the merged list
   above is the single display, and its own would land in the card header. */
.pa-attach-add :deep(.ant-upload-list) {
  display: none;
}
</style>
