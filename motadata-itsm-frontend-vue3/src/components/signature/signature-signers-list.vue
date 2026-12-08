<template>
  <div class="signature-signers-list">
    <FlotoCrudContainer
      v-if="!loading"
      ref="listRef"
      as-table
      :columns="columns"
      :fetch-fn="getSigners"
      class="h-100 signers-crud"
    >
      <template v-slot:form>
        <span />
      </template>
      <!-- Every signer is listed, no pager. -->
      <template v-slot:pagination><span /></template>
      <template v-slot:approverName="{ item }">
        <td class="text-ellipsis">
          <span class="flex items-center">
            <FlotoUserAvatar v-if="item.userId" :size="20" :user-id="item.userId" />
            <span class="min-w-0" :class="item.userId && 'ml-2'">
              <!-- Name over email — this table has no separate Email column. -->
              <span
                class="block text-ellipsis text-[color:var(--detail-text)] text-[length:var(--text-sm)] font-medium leading-[18px]"
              >
                {{ item.approverName }}
              </span>
              <span
                class="block text-ellipsis text-[color:var(--detail-text-muted)] text-[length:var(--text-sm)] font-normal leading-[18px]"
                :title="item.approverEmail"
              >
                {{ item.approverEmail }}
              </span>
            </span>
          </span>
        </td>
      </template>
      <template v-slot:status="{ item }">
        <td>
          <SignatureStatusIcon :status="item.digitalSignatureSignerStatus" />
        </td>
      </template>
      <template v-slot:approvedUserEmail="{ item }">
        <!-- Signing time folds in under the signer's email rather than taking a
             column of its own. Until the signer acts neither exists, so the cell
             collapses to a single placeholder instead of stacking two. -->
        <td class="truncate" :title="item.approvedUserEmail || undefined">
          <template v-if="item.approvedUserEmail || item.signedTime">
            <span v-if="item.approvedUserEmail" class="block text-ellipsis">
              {{ item.approvedUserEmail }}
            </span>
            <span
              v-if="item.signedTime"
              class="block text-ellipsis text-[color:var(--detail-text-muted)] text-[length:var(--text-sm)] font-normal leading-[18px]"
            >
              {{ datetime(item.signedTime) }}
            </span>
          </template>
          <span v-else>---</span>
        </td>
      </template>
      <template v-slot:action="{ item, items }">
        <td class="text-right">
          <span class="flex items-center gap-2 flex-wrap justify-end">
            <div>
              <MTooltip v-if="!hideAction">
                <template v-slot:trigger>
                  <MButton
                    shape="circle"
                    class="!mx-1 button-warning"
                    variant="default"
                    :style="warningButtonStyle"
                    :disabled="pendingAction(item.id) === 'remind' || isRemindDeleteDisabled(item)"
                    @click="handleRemindSigner(item)"
                  >
                    <MIcon
                      :name="pendingAction(item.id) === 'remind' ? 'spinner-third' : 'bell'"
                      size="sm"
                      :class="{
                        'fa-spin': pendingAction(item.id) === 'remind',
                      }"
                    />
                  </MButton>
                </template>
                {{ t('remind') }}
              </MTooltip>
              <!-- <MTooltip>
                <template v-slot:trigger>
                  <MButton
                    shape="circle"
                    class="!mx-1 button-primary"
                    variant="default"
                    :style="primaryButtonStyle"
                    :disabled="pendingAction(item.id) === 'download'"
                    @click="handleDownloadSigner(item)"
                  >
                    <MIcon
                      :name="
                        pendingAction(item.id) === 'download' ? 'spinner-third' : 'file-import'
                      "
                      size="sm"
                      :class="{
                        'fa-spin': pendingAction(item.id) === 'download',
                      }"
                    />
                  </MButton>
                </template>
                {{ t('download') }}
              </MTooltip> -->
              <FlotoDeleteBtn
                v-if="!hideAction && canDeleteSignature"
                id="delete-btn"
                :message="
                  t('confirm_delete_item', {
                    item: `${tc('signer')}`,
                  })
                "
                :disabled="
                  !item.deleteableOob ||
                  pendingAction(item.id) === 'delete' ||
                  isRemindDeleteDisabled(item)
                "
                @confirm="handleRemoveSigner(item, items)"
              >
                <template v-slot:trigger>
                  <MTooltip>
                    <template v-slot:trigger>
                      <MButton
                        variant="default"
                        shape="circle"
                        class="!mx-1 button-error"
                        :style="errorButtonStyle"
                        :disabled="
                          pendingAction(item.id) === 'delete' || isRemindDeleteDisabled(item)
                        "
                      >
                        <MIcon
                          :name="
                            pendingAction(item.id) === 'delete' ? 'spinner-third' : 'trash-alt'
                          "
                          size="sm"
                          :class="{
                            'fa-spin': pendingAction(item.id) === 'delete',
                          }"
                        />
                      </MButton>
                    </template>
                    {{ t('delete') }}
                  </MTooltip>
                </template>
              </FlotoDeleteBtn>
            </div>
          </span>
        </td>
      </template>
    </FlotoCrudContainer>
    <FlotoTableSkeleton v-else />
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { colors, getTagStyleFromColor } from '@/utils/color'
import { usePreferenceComputed } from '@/state/preference/helpers'
import datetime from '@/filters/datetime'
import SignatureStatusIcon from './signature-status-icon.vue'
import {
  removeSignerFromEnvelopeApi,
  remindSignerApi,
  downloadSignerApi,
} from '@/modules/digital-signature/digital-signature-api'
import { useI18n } from '@/composables/useI18n'
import constants from '@/constants'

const { theme, myAllowedModules } = usePreferenceComputed()

const props = defineProps({
  signers: { type: Array, default: () => [] },
  disabled: { type: Boolean, default: false },
  loading: { type: Boolean, default: false },
  hideAction: { type: Boolean, default: false },
  moduleName: { type: String, default: '' },
  approvalId: { type: Number, default: null },
  digitalSignatureStatus: { type: String, default: null },
})

const emit = defineEmits(['signer-removed'])

const { t, tc } = useI18n()

// service_catalog has no permission namespace of its own; it inherits request's.
const permissionModule = computed(() =>
  props.moduleName === constants.SERVICE_CATALOG ? constants.REQUEST : props.moduleName
)

const canDeleteSignature = computed(() =>
  myAllowedModules.value.includes(`${permissionModule.value}.digital_signature.delete`)
)
const listRef = ref(null)
const pendingActions = ref({})

// Per-signer statuses where the signer is still awaiting action — Remind/Delete stay enabled.
// Any other status (signed, declined, failed, ...) disables those buttons for THAT signer only.
const ACTIVE_SIGNER_STATUSES = ['in_progress', 'sent', 'viewed']

// Envelope-level gate: Remind/Delete are only available while the envelope itself
// is still active (in progress or pending). Any other envelope status disables
// those buttons for all signers.
const ACTIVE_ENVELOPE_STATUSES = ['in_progress', 'pending']

const isEnvelopeActive = computed(() => {
  const status = props.digitalSignatureStatus
  return status != null && ACTIVE_ENVELOPE_STATUSES.includes(status.toLowerCase())
})

function isRemindDeleteDisabled(item) {
  if (!isEnvelopeActive.value) return true
  const status = item?.digitalSignatureSignerStatus
  return status != null && !ACTIVE_SIGNER_STATUSES.includes(status.toLowerCase())
}

function pendingAction(itemId) {
  return pendingActions.value[itemId] ?? null
}

function withPendingAction(itemId, actionType, fn) {
  if (itemId == null) return fn()
  pendingActions.value = { ...pendingActions.value, [itemId]: actionType }
  return Promise.resolve(fn()).finally(() => {
    const next = { ...pendingActions.value }
    delete next[itemId]
    pendingActions.value = next
  })
}

// The email stacks under the signer name and the signing time under Signed By,
// matching the Approvals tab's compacted table.
const columns = computed(() => [
  {
    name: t('signer'),
    key: 'approverName',
  },
  {
    name: t('status'),
    key: 'status',
  },
  {
    name: t('signed_by'),
    key: 'approvedUserEmail',
    minWidth: '240px',
  },
  {
    name: t('action'),
    key: 'action',
    // ListTable passes `class` straight onto the header cell, so the column
    // sits right-aligned without a stylesheet.
    class: 'text-right',
    align: 'right',
  },
])

const warningButtonStyle = computed(() => getTagStyleFromColor(colors.warning, theme.value))

const errorButtonStyle = computed(() => getTagStyleFromColor(colors.error, theme.value))

const primaryButtonStyle = computed(() => getTagStyleFromColor(colors.primary, theme.value))

const getSigners = (limit, offset) => {
  const list = props.signers || []
  return Promise.resolve({
    items: list,
    total: list.length,
  })
}

async function handleRemoveSigner(item, items) {
  const approvalId = item?.approvalId ?? props.approvalId
  if (approvalId == null || item?.id == null) return
  await withPendingAction(item.id, 'delete', () => removeSignerFromEnvelopeApi(approvalId, item.id))
  // When the last signer is deleted the envelope itself is gone on the backend,
  // so the parent must refetch the whole signature-request list to drop the now
  // empty accordion (mirrors the approval tab's last-approver behaviour).
  const isLastSigner = (items?.length ?? (props.signers || []).length) <= 1
  emit('signer-removed', { approvalId, isLastSigner })
  if (!isLastSigner) {
    listRef.value?.refresh?.()
  }
}

async function handleRemindSigner(item) {
  const approvalId = item?.approvalId ?? props.approvalId
  if (approvalId == null || item?.id == null) return
  await withPendingAction(item.id, 'remind', () => remindSignerApi(approvalId, item.id))
}

async function handleDownloadSigner(item) {
  const approvalId = item?.approvalId ?? props.approvalId
  if (approvalId == null || item?.id == null) return
  await withPendingAction(item.id, 'download', () => downloadSignerApi(approvalId))
}

watch(
  () => props.signers,
  () => {
    listRef.value?.refresh?.()
  },
  { deep: true }
)
</script>
