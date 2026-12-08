<template>
  <MRow :gutter="0" class="flex-1 p-2">
    <MCol :size="12">
      <FlotoCrudContainer
        ref="signatureListRef"
        :scrollable="false"
        :fetch-fn="fetchAllSignatureRequests"
        :update-fn="getSignatureRequest"
        :disabled="props.disabled"
        skeleton="card-list"
      >
        <template #form>
          <span />
        </template>
        <!-- Every signature request is listed, no pager. -->
        <template #pagination><span /></template>
        <template #list-items="{ items, replaceItem }">
          <!-- Vertical stack of signature-request cards, same shell the
               Approvals tab uses. -->
          <div class="flex flex-1 flex-col gap-2">
            <DetailCard
              v-for="sig in items"
              :key="getKey(sig)"
              collapsible
              dense
              interactive
              :default-open="false"
              :padded="false"
              @update:open="onCardToggle($event, sig, replaceItem)"
            >
              <template #header>
                <SignatureHeader :signature-request="sig" :disabled="props.disabled" />
              </template>
              <SignatureSignersList
                :signers="sig.signers || []"
                :loading="signersLoadingMap[getKey(sig)]"
                :disabled="props.disabled"
                :hide-action="isPortalLogin ? true : props.disabled"
                :module-name="props.moduleName"
                :approval-id="sig.id"
                :digital-signature-status="sig.digitalSignatureStatus"
                @signer-removed="onSignerRemoved($event, sig, replaceItem)"
              />
            </DetailCard>
          </div>
        </template>
      </FlotoCrudContainer>
    </MCol>
  </MRow>
</template>

<script setup>
import {
  searchResourceDigitalSignaturesApi,
  searchApprovalSignersByQualApi,
} from '@/modules/digital-signature/digital-signature-api'
import SignatureHeader from './signature-header.vue'
import SignatureSignersList from './signature-signers-list.vue'
import DetailCard from '@/components/detail-card/detail-card.vue'
import { ref, reactive } from 'vue'
import { useAuthComputed } from '@/state/auth/helpers'

defineOptions({ name: 'SignatureContainer' })

const { isPortalLogin } = useAuthComputed()

const props = defineProps({
  disabled: { type: Boolean, default: false },
  moduleName: { type: String, required: true },
  resourceId: { type: Number, required: true },
  resource: { type: Object, required: true },
})

const emit = defineEmits(['refresh', 'refresh-page'])

const signatureListRef = ref(null)
const signersLoadingMap = reactive({})

const fetchAllSignatureRequests = (limit, offset) => {
  return searchResourceDigitalSignaturesApi(
    props.moduleName,
    props.resourceId,
    undefined,
    limit ?? 25,
    offset
  )
}

const getSignatureRequest = (data) => {
  return searchApprovalSignersByQualApi(data.id, undefined, 1000, 0).then(({ items }) => {
    emit('refresh')
    return { ...data, signers: items || [] }
  })
}

const getKey = (sig) => {
  return sig.id
}

/**
 * Signers are lazy-loaded the first time a card is expanded, via the approval
 * signers/byqual API (same as the approval tab).
 */
function onCardToggle(open, sig, replaceItem) {
  if (!open || !replaceItem || !sig) return
  if (sig.signers && sig.signers.length > 0) return
  const approvalId = getKey(sig)
  if (approvalId == null) return
  loadSignersForApproval(sig, replaceItem, approvalId)
}

/**
 * Reload the signer list for a single envelope via the byqual API and swap it
 * back into that panel. Signers are lazy-loaded per panel, so we must refresh
 * only the affected envelope — never the whole request list, which would reset
 * every panel's signers to the empty placeholder.
 */
function loadSignersForApproval(item, replaceItem, approvalId) {
  const idForLoading = getKey(item)
  signersLoadingMap[idForLoading] = true
  return searchApprovalSignersByQualApi(approvalId, undefined, 1000, 0)
    .then(({ items: signerList }) => {
      replaceItem({ ...item, signers: signerList || [] }, item)
    })
    .finally(() => {
      delete signersLoadingMap[idForLoading]
    })
}

function onSignerRemoved(payload, sig, replaceItem) {
  if (!sig) return
  // Last signer removed → the envelope no longer exists on the backend.
  // Refetch the signature-request list so the empty accordion disappears,
  // instead of patching the panel with an empty signer list.
  if (payload?.isLastSigner) {
    signatureListRef.value?.refresh?.()
    emit('refresh')
    return
  }
  if (!replaceItem) return
  const approvalId = payload?.approvalId ?? getKey(sig)
  if (approvalId == null) return
  loadSignersForApproval(sig, replaceItem, approvalId)
}
</script>
