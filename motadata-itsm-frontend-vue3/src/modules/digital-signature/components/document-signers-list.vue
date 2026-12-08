<template>
  <div class="w-full">
    <SortableList
      v-model="localSigners"
      tag="div"
      class="signers-sortable flex flex-col list-none p-0 m-0"
      item-key-prop="id"
      :disabled="!sequentialSend"
    >
      <template #item="{ item: signer }">
        <div
          class="border rounded-lg !mb-2 overflow-hidden last:mb-0 bg-[var(--page-background-color)] border-[var(--border-color)]"
          :class="[
            activeSignerId === signer.id
              ? 'border border-[var(--primary-faded-bg)]'
              : 'border-neutral-lighter',
            { 'signer-card--expanded': openSignerPanelKey === signer.id },
          ]"
        >
          <div
            class="flex items-center gap-2 px-3 py-2.5 cursor-pointer min-h-[40px] border-b-0 transition-colors signer-card__header bg-[var(--neutral-lightest)]"
            :class="{
              'border-b border-[var(--border-color)]': openSignerPanelKey === signer.id,
            }"
            @click="toggleExpand(signer.id)"
            @mouseenter="hoveredSignerId = signer.id"
            @mouseleave="hoveredSignerId = null"
          >
            <MIcon
              v-if="!isPreview && sequentialSend"
              name="drag"
              class="text-neutral-light shrink-0 cursor-grab active:cursor-grabbing p-0.5"
            />
            <div
              class="flex items-center gap-2 min-w-0 flex-1 cursor-pointer self-stretch"
              @click="onSignerNameAreaClick(signer.id, $event)"
            >
              <InlineEdit
                :ref="(el) => setInlineEditRef(signer.id, el)"
                :model-value="signer.signerAlias"
                :disabled="!isSignerFieldEditable(signer)"
                :can-delete="false"
                class="inline-edit-signer-name min-w-0 flex-1"
                :item-style="{ border: 'none', padding: 0, margin: 0 }"
                @update:model-value="(v) => updateSignerField(signer.id, 'signerAlias', v)"
                @current-editing="(isEditing) => onInlineEditEditing(signer.id, isEditing)"
              >
                <template #item-renderer>
                  <span
                    class="font-normal overflow-hidden text-ellipsis whitespace-nowrap text-[var(--page-text-color)]"
                  >
                    {{ getSignerHeaderDisplay(signer) }}
                  </span>
                </template>
              </InlineEdit>
            </div>
            <div
              v-if="!isPreview"
              class="flex items-center gap-1 shrink-0 transition-opacity duration-150"
              :class="hoveredSignerId === signer.id ? 'opacity-100' : 'opacity-0'"
            >
              <MButton
                v-if="isSignerFieldEditable(signer) && editingSignerId !== signer.id"
                variant="default"
                shape="circle"
                class="small-icon-button"
                :aria-label="t('edit')"
                @click.stop="openInlineEdit(signer.id)"
              >
                <MIcon name="pencil" />
              </MButton>
              <MButton
                v-if="!isSignerFieldEditable(signer)"
                variant="default"
                shape="circle"
                class="small-icon-button"
                :aria-label="t('edit')"
                @click.stop="focusSigner(signer.id)"
              >
                <MIcon name="pencil" />
              </MButton>
              <MButton
                v-if="localSigners.length > 1"
                variant="default"
                shape="circle"
                class="small-icon-button"
                :aria-label="t('delete')"
                @click.stop="removeSigner(signer)"
              >
                <MIcon name="trash-alt" class="text-secondary-red" />
              </MButton>
            </div>
          </div>
          <div
            v-show="openSignerPanelKey === signer.id"
            class="px-2.5 pt-2 pb-2.5 bg-[var(--page-background-color)]"
          >
            <FlotoForm class="compact-label">
              <FlotoFormItem
                :vid="`signer-${signer.id}-name`"
                :label="''"
                :validationLabel="t('name')"
                :rules="isSignerFieldEditable(signer) ? { required: true } : undefined"
                type="text"
                :placeholder="t('enter_name')"
                :model-value="getSignerDisplayName(signer)"
                :disabled="!isSignerFieldEditable(signer)"
                @update:model-value="(v) => updateSignerField(signer.id, 'name', v)"
              >
                <template #label>
                  <div class="flex items-center justify-between gap-2 w-full">
                    <span>
                      <span class="text-neutral-light">{{ t('name') }}</span>
                      <span
                        v-if="isSignerFieldEditable(signer)"
                        class="!text-[var(--secondary-red)] !text-md"
                      >
                        *</span
                      >
                    </span>
                    <span
                      v-if="!isPreview && !hasSignerDataApplied(signer)"
                      class="text-primary text-sm border-0 cursor-pointer hover:underline"
                      @click.stop="openSetSignerModal(signer)"
                    >
                      {{ t('set_signer') }}
                    </span>
                  </div>
                </template>
              </FlotoFormItem>
              <FlotoFormItem
                :vid="`signer-${signer.id}-email`"
                :label="t('email')"
                :validationLabel="t('email')"
                :rules="getSignerEmailRules(signer)"
                type="email"
                :placeholder="t('enter_email')"
                :model-value="getSignerDisplayEmail(signer)"
                :disabled="!isSignerFieldEditable(signer)"
                @update:model-value="(v) => updateSignerField(signer.id, 'email', v)"
              />
              <p
                v-if="!isPreview && hasSignerDataApplied(signer)"
                class="text-sm text-primary hover:underline cursor-pointer"
                @click.stop="resetSigner(signer)"
              >
                {{ t('reset_signer') }}
              </p>
              <template #submit><span /></template>
            </FlotoForm>
          </div>
        </div>
      </template>
    </SortableList>
    <SetSignerModal
      v-model:open="setSignerModalOpen"
      :module="module"
      :resource-id="resourceId"
      :signer="signerForSetSignerModal"
      :signer-options="signerOptions"
      @add="onSetSignerAdd"
    />
    <FlotoConfirmModal
      :open="showDeleteConfirm"
      @cancel="showDeleteConfirm = false"
      @confirm="confirmRemoveSigner"
    >
      <template #icon>
        <MIcon name="trash-alt" class="w-full text-secondary-red" size="2x" />
      </template>
      <template #message>
        {{
          t('confirm_delete', {
            resource: signerToDelete?.signerAlias || signerToDelete?.role || t('signer'),
          })
        }}
      </template>
    </FlotoConfirmModal>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import { useI18n } from '@/composables/useI18n'
import SortableList from '@/components/sortable/sortable-list.vue'
import InlineEdit from '@/components/inline-edit/inline-edit.vue'
import SetSignerModal from '@/modules/digital-signature/components/set-signer-modal.vue'
import { getSupportDataApi } from '@/modules/approval/approval-api.js'
import { REFERENCE_USER_ROLES } from '@/data/digital-signature'
import Constants from '@/constants'
import { useTechnicianStore } from '@/state/technician/technicianStore'

defineOptions({ name: 'DocumentSignersList' })

function getSignersPayloadForApi(signers) {
  if (!Array.isArray(signers)) return []
  return signers.map((s, i) => {
    const signingOrder = s.signingOrder ?? s.order ?? i + 1
    const anchorString = s.anchorString ?? `signature_${signingOrder}`
    const base = {
      type: s.type || 'ExternalUserSignerConfig',
      signingOrder,
      anchorString,
    }
    switch (base.type) {
      case 'SystemUserSignerConfig':
        return {
          ...base,
          userId: s.userId,
          ...(s.signerAlias != null && s.signerAlias !== '' ? { signerAlias: s.signerAlias } : {}),
        }
      case 'CustomFieldSignerConfig':
        return {
          ...base,
          value: s.value,
          customField: s.customField === true,
          ...(s.signerAlias != null && s.signerAlias !== '' ? { signerAlias: s.signerAlias } : {}),
        }
      case 'ReferencedUserSignerConfig':
        return {
          ...base,
          referenceUser: s.referenceUser,
          ...(s.signerAlias != null && s.signerAlias !== '' ? { signerAlias: s.signerAlias } : {}),
        }
      case 'ExternalUserSignerConfig':
      default:
        return {
          ...base,
          type: 'ExternalUserSignerConfig',
          signerName: s.name ?? '',
          signerEmail: s.email ?? '',
          ...(s.signerAlias != null && s.signerAlias !== '' ? { signerAlias: s.signerAlias } : {}),
        }
    }
  })
}

const technicianStore = useTechnicianStore()

const hoveredSignerId = ref(null)
const editingSignerId = ref(null)
const inlineEditRefs = ref({})
const setSignerModalOpen = ref(false)
const signerForSetSignerModal = ref(null)
const showDeleteConfirm = ref(false)
const signerToDelete = ref(null)

/** From Users from supportedData API – used to resolve Custom signer value to displayName (e.g. "Requester") */
const fromUsersList = ref([])

function setInlineEditRef(signerId, el) {
  if (el) {
    inlineEditRefs.value[signerId] = el
  }
}

function openInlineEdit(signerId) {
  inlineEditRefs.value[signerId]?.edit?.()
}

function onInlineEditEditing(signerId, isEditing) {
  editingSignerId.value = isEditing ? signerId : null
}

function onSignerNameAreaClick(signerId, event) {
  if (editingSignerId.value === signerId) {
    event.stopPropagation()
  } else {
    event.stopPropagation()
    toggleExpand(signerId)
  }
}

const props = defineProps({
  module: { type: String, default: '' },
  signers: { type: Array, required: true },
  sequentialSend: { type: Boolean, default: false },
  activeSignerId: { type: String, default: null },
  openSignerPanelKey: { type: String, default: null },
  isPreview: { type: Boolean, default: false },
  signerOptions: { type: Array, default: () => [] },
  resourceId: { type: [String, Number], default: null },
})

const emit = defineEmits(['update:signers', 'update:activeSignerId', 'update:openSignerPanelKey'])

const { t } = useI18n()

/** Resolve system user name/email from signerOptions or technician store by userId */
function resolveSystemUserFromOptions(userId) {
  if (userId == null || userId === '') return { name: '', email: '' }
  const opt = (props.signerOptions || []).find(
    (o) => String(o.value) === String(userId) || String(o.id) === String(userId)
  )
  if (opt) {
    return {
      name: opt.label ?? opt.name ?? opt.text ?? '',
      email: opt.email ?? '',
    }
  }
  // Fallback to technician store
  const user = technicianStore.technician(userId)
  if (user && (user.name || user.email)) {
    return { name: user.name || '', email: user.email || '' }
  }
  return { name: '', email: '' }
}

function getResolvedFromUserDisplayName(signer) {
  const match = fromUsersList.value.find((field) => field.referencedField === signer.value)
  return match?.displayName
}

function getSignerHeaderDisplay(signer) {
  const alias = (signer.signerAlias ?? '').trim()
  if (alias) return alias
  return getSignerDisplayName(signer) || signer.role || ''
}

function getSignerDisplayName(signer) {
  if (!signer) return ''
  if (signer.type === 'ReferencedUserSignerConfig') {
    return t('owner_name', {
      owner: REFERENCE_USER_ROLES[signer.referenceUser],
    })
  }
  if (signer.type === 'CustomFieldSignerConfig') {
    const customName = (signer.name || '').trim()
    if (customName) return customName
    const source = (getResolvedFromUserDisplayName(signer) || signer.sourceLabel) ?? ''
    return source ? t('owner_name', { owner: source }) : ''
  }
  if (signer.type === 'SystemUserSignerConfig' && signer.userId != null) {
    const resolved = resolveSystemUserFromOptions(signer.userId)
    return signer.name ?? resolved.name ?? ''
  }
  return signer.name ?? ''
}

function getSignerDisplayEmail(signer) {
  if (!signer) return ''
  if (signer.type === 'ReferencedUserSignerConfig') {
    return t('owner_email', {
      owner: REFERENCE_USER_ROLES[signer.referenceUser],
    })
  }
  if (signer.type === 'CustomFieldSignerConfig') {
    const source =
      (getResolvedFromUserDisplayName(signer) || signer.sourceLabel) ?? signer.name ?? ''
    return source ? t('owner_email', { owner: source }) : ''
  }
  if (signer.type === 'SystemUserSignerConfig' && signer.userId != null) {
    const resolved = resolveSystemUserFromOptions(signer.userId)
    return resolved.email || signer.email || ''
  }
  return signer.email ?? ''
}

function isSignerFieldEditable(signer) {
  if (!signer) return false
  return true
}

function isExternalSigner(signer) {
  if (!signer) return false
  const type = signer.type || 'ExternalUserSignerConfig'
  return type === 'ExternalUserSignerConfig'
}

function getSignerEmailRules(signer) {
  if (!isSignerFieldEditable(signer)) return undefined
  if (isExternalSigner(signer)) return { required: true, email: true }
  return { required: true }
}

function hasSignerDataApplied(signer) {
  if (!signer) return false
  const type = signer.type || 'ExternalUserSignerConfig'
  if (type === 'SystemUserSignerConfig' && signer.userId != null) return true
  if (type === 'CustomFieldSignerConfig' && (signer.value != null || signer.customField))
    return true
  if (type === 'ReferencedUserSignerConfig' && signer.referenceUser) return true
  if ((type === 'ExternalUserSignerConfig' || !signer.type) && (signer.name || signer.email))
    return true
  return false
}

/** Reset this signer to default (ExternalUserSignerConfig with empty name/email) */
function resetSigner(signer) {
  const index = props.signers.findIndex((s) => s.id === signer.id)
  if (index === -1) return
  const order = signer.order ?? signer.signingOrder ?? index + 1
  const anchorString = signer.anchorString ?? `signature_${order}`
  const defaultRole = signer.role ?? `Signer ${order}`
  const reset = {
    id: signer.id,
    type: 'ExternalUserSignerConfig',
    signingOrder: order,
    anchorString,
    order,
    name: '',
    email: '',
    role: defaultRole,
    signerAlias: defaultRole,
  }
  const list = props.signers.map((s) => (s.id === signer.id ? reset : s))
  emit('update:signers', list)
}

function normalizeOrder(list) {
  return (list || []).map((s, i) => ({
    ...s,
    order: i + 1,
    anchorString: `signature_${i + 1}`,
  }))
}

const localSigners = computed({
  get: () => props.signers,
  set: (val) => emit('update:signers', normalizeOrder(val)),
})

function toggleExpand(signerId) {
  const next = props.openSignerPanelKey === signerId ? null : signerId
  emit('update:openSignerPanelKey', next)
  if (next) emit('update:activeSignerId', next)
}

function focusSigner(signerId) {
  emit('update:openSignerPanelKey', signerId)
  emit('update:activeSignerId', signerId)
}

function updateSignerField(signerId, field, value) {
  const list = props.signers.map((s) => (s.id === signerId ? { ...s, [field]: value } : s))
  emit('update:signers', list)
}

function removeSigner(signer) {
  if (props.signers.length <= 1) return
  signerToDelete.value = signer
  showDeleteConfirm.value = true
}

function confirmRemoveSigner() {
  const signer = signerToDelete.value
  if (!signer) return
  const index = props.signers.findIndex((s) => s.id === signer.id)
  if (index === -1 || props.signers.length <= 1) {
    showDeleteConfirm.value = false
    signerToDelete.value = null
    return
  }
  const list = [...props.signers]
  list.splice(index, 1)
  list.forEach((s, i) => {
    s.order = i + 1
    s.anchorString = `signature_${i + 1}`
  })
  emit('update:signers', list)
  if (props.activeSignerId === signer.id) {
    const next = list[0]?.id ?? null
    emit('update:activeSignerId', next)
    emit('update:openSignerPanelKey', next)
  } else if (props.openSignerPanelKey === signer.id) {
    emit('update:openSignerPanelKey', list[0]?.id ?? null)
  }
  showDeleteConfirm.value = false
  signerToDelete.value = null
}

function openSetSignerModal(signer) {
  signerForSetSignerModal.value = signer
  setSignerModalOpen.value = true
}

function onSetSignerAdd(config) {
  const signer = signerForSetSignerModal.value
  if (!signer || !config || !config.type) return

  const index = props.signers.findIndex((s) => s.id === signer.id)
  const signingOrder = signer.order ?? signer.signingOrder ?? index + 1
  const anchorString = signer.anchorString ?? `signature_${signingOrder}`

  const base = {
    ...signer,
    type: config.type,
    signingOrder,
    anchorString,
    order: signingOrder,
    name: config.displayLabel ?? signer.name,
    email: config.displayEmail ?? signer.email,
  }

  let merged
  if (config.type === 'SystemUserSignerConfig') {
    merged = { ...base, userId: config.userId }
  } else if (config.type === 'CustomFieldSignerConfig') {
    merged = {
      ...base,
      value: config.value,
      customField: config.customField,
      sourceLabel: config.displayLabel ?? '',
      name: '',
      email: '',
    }
  } else if (config.type === 'ReferencedUserSignerConfig') {
    merged = {
      ...base,
      referenceUser: config.referenceUser,
      sourceLabel: config.displayLabel ?? '',
      name: '',
      email: '',
    }
  } else {
    merged = base
  }

  const list = props.signers.map((s) => (s.id === signer.id ? merged : s))
  emit('update:signers', list)
}

watch(
  () => [props.signers, props.signerOptions, fromUsersList.value],
  () => {
    const signers = props.signers || []
    const normalized = signers.map((s) => {
      const currentAlias = (s.signerAlias ?? '').trim()
      if (currentAlias) return s
      const defaultDisplay = getSignerHeaderDisplay(s)
      if (!defaultDisplay) return s
      return { ...s, signerAlias: defaultDisplay }
    })
    const hasChange = normalized.some(
      (n, i) => (n.signerAlias ?? '') !== (signers[i].signerAlias ?? '')
    )
    if (hasChange) emit('update:signers', normalized)
  },
  { deep: true }
)

watch(
  () => [props.signers, props.signerOptions],
  () => {
    const signers = props.signers || []
    let updated = false
    const list = signers.map((s) => {
      if (s.type === 'SystemUserSignerConfig' && s.userId != null && (!s.name || !s.email)) {
        const resolved = resolveSystemUserFromOptions(s.userId)
        const name = s.name || resolved.name
        const email = s.email || resolved.email
        // Only emit when values actually change, otherwise the deep watcher
        // re-fires on its own new array reference forever (recursive updates).
        if (name !== s.name || email !== s.email) {
          updated = true
          return { ...s, name, email }
        }
      }
      return s
    })
    if (updated) emit('update:signers', list)
  },
  { deep: true }
)

watch(
  () => props.signers,
  (signers) => {
    const payload = getSignersPayloadForApi(signers)
  },
  { deep: true, immediate: true }
)

async function fetchFromUsers() {
  if (!props.module || props.isPreview) return
  try {
    const normalizedModule = props.module.replace(/-/g, '_')
    const id = normalizedModule === Constants.SERVICE_CATALOG ? props.resourceId : undefined
    const data = await getSupportDataApi(props.module, id)
    const fromUsers =
      (data?.actions || []).find((a) => (a.fieldDetailsMap?.fromUsers || []).length)
        ?.fieldDetailsMap?.fromUsers ?? []
    fromUsersList.value = Array.isArray(fromUsers) ? fromUsers : []
  } catch {
    fromUsersList.value = []
  }
}

function resolveSystemUserSigners() {
  if (props.isPreview) return
  const signers = props.signers || []
  let updated = false
  const list = signers.map((s) => {
    if (s.type === 'SystemUserSignerConfig' && s.userId != null && !s.name) {
      const user = technicianStore.technician(s.userId)
      if (user && (user.name || user.email)) {
        updated = true
        return { ...s, name: user.name || '', email: user.email || '' }
      }
    }
    return s
  })
  if (updated) emit('update:signers', list)
}

onMounted(() => {
  fetchFromUsers()
  resolveSystemUserSigners()
})
watch(
  () => [props.module, props.isPreview, props.resourceId],
  () => fetchFromUsers()
)
</script>
