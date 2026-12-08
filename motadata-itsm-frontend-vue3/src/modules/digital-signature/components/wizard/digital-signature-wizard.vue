<template>
  <FlotoFixedView class="digital-signature-wizard bg-[var(--page-background-color)]">
    <!-- Header using FlotoPageHeader -->
    <FlotoPageHeader
      :title="t('digital_signature_template')"
      :back-link="{
        name: 'digital-signature-provider',
        query: { tab: 'template' },
      }"
      use-divider
    />

    <!-- Step Progress Indicator and Actions Combined -->
    <div
      class="px-4 pb-2 border-b border-[var(--border-color)] flex items-center justify-between flex-shrink-0 bg-[var(--page-background-color)]"
    >
      <MSteps :active="currentStep" class="max-w-md w-full custom-steps !m-0">
        <MStep :title="t('template_details')" @click="goToStep(0)" class="cursor-pointer" />
        <MStep :title="t('document_setup')" @click="goToStep(1)" class="cursor-pointer" />
      </MSteps>

      <div class="flex items-center gap-2">
        <MButton variant="default" @click="emit('cancel')" class="!mx-1">
          {{ t('cancel') }}
        </MButton>
        <MButton
          variant="primary"
          :loading="saving"
          @click="handleSaveAndNext"
          class="!mx-1 px-8 font-bold"
        >
          {{ isLastStep ? t('save') : t('next') }}
        </MButton>
      </div>
    </div>

    <!-- Wizard Body -->
    <div class="flex-1 overflow-hidden relative bg-[var(--page-background-color)]">
      <div v-if="currentStep === 0" class="step-container h-full">
        <FlotoScrollView class="h-full">
          <TemplateDetailsStep
            ref="stepRef"
            v-model="wizardData.details"
            :module="module"
            @submit="handleSaveAndNext"
          />
        </FlotoScrollView>
      </div>
      <div
        v-else-if="currentStep === 1"
        class="step-container h-full w-full min-w-0 overflow-hidden"
      >
        <DocumentSetupStep
          ref="stepRef"
          :module="wizardData.details.module"
          :service-catalog-id="wizardData.details.serviceCatalogId"
          v-model:content="wizardData.document.content"
          v-model:template-file="wizardData.document.file"
          v-model:signers="wizardData.signers"
          v-model:fields="wizardData.document.fields"
          v-model:sequential-send="wizardData.sequentialSend"
        />
      </div>
    </div>
  </FlotoFixedView>
</template>

<script setup>
import { ref, computed, onMounted, watch, reactive, nextTick } from 'vue'
import TemplateDetailsStep from './steps/template-details-step.vue'
import DocumentSetupStep from './steps/document-setup-step.vue'
import { useI18n } from '@/composables/useI18n'

const props = defineProps({
  editItem: { type: Object, default: null },
  module: { type: String, default: 'request' },
})

const emit = defineEmits(['cancel', 'save'])

const { t } = useI18n()
const currentStep = ref(0)
const saving = ref(false)
const stepRef = ref(null)

const wizardData = reactive({
  details: {
    name: '',
    description: '',
    module: props.module,
    provider: undefined,
    providerId: undefined,
    refModel: props.module,
    serviceCatalogId: 0,
  },
  signers: [
    {
      id: '1',
      type: 'ExternalUserSignerConfig',
      anchorString: 'signature_1',
      order: 1,
      role: 'Signer 1',
      signerAlias: 'Signer 1',
      name: '',
      email: '',
      expanded: true,
    },
  ],
  document: {
    content: '',
    file: null,
    fields: [],
  },
  sequentialSend: true,
  enabled: true,
})

const isLastStep = computed(() => currentStep.value === 1)

const handleSaveAndNext = async () => {
  const isValid = await stepRef.value?.validate()
  if (!isValid) return

  if (isLastStep.value) {
    await nextTick()
    // Use raw rich editor HTML (what user sees/edits in the editor), not preview or getContentForPayload
    const editorContent = stepRef.value?.getEditorContent?.()
    const documentContent =
      editorContent != null && editorContent !== '' ? editorContent : wizardData.document.content

    // Build signers with signerTabConfigs from document.fields (xPosition, yPosition, pageNumber per signer)
    const fields = wizardData.document.fields || []
    const signersWithTabConfigs = wizardData.signers.map((signer) => {
      const signerTabConfigs = fields
        .filter((f) => String(f.signerId ?? '') === String(signer.id ?? ''))
        .map((f) => ({
          xPosition: f.x ?? 0,
          yPosition: f.y ?? 0,
          pageNumber: (f.pageIndex ?? 0) + 1,
        }))
      return { ...signer, signerTabConfigs }
    })

    const payload = {
      ...wizardData,
      document: {
        ...wizardData.document,
        content: documentContent,
      },
      signers: signersWithTabConfigs,
    }
    saving.value = true
    try {
      emit('save', payload)
    } finally {
      saving.value = false
    }
  } else {
    currentStep.value++
  }
}

const goToStep = (step) => {
  if (step < currentStep.value) {
    currentStep.value = step
  }
}

function applyEditItem(editItem) {
  if (!editItem) return
  const details = editItem.details || editItem
  Object.assign(wizardData.details, details)
  if (editItem.id != null) {
    wizardData.details.id = editItem.id
  }
  const rawProviderId =
    details.providerId ?? details.provider ?? editItem.providerId ?? editItem.provider
  if (rawProviderId != null && rawProviderId !== '') {
    const num = Number(rawProviderId)
    wizardData.details.providerId = Number.isNaN(num) ? rawProviderId : num
    wizardData.details.provider = wizardData.details.providerId
  }
  if (details.refModel != null && details.refModel !== '') {
    wizardData.details.refModel = details.refModel
  }
  if (details.serviceCatalogId != null) {
    wizardData.details.serviceCatalogId = details.serviceCatalogId
  }
  if (editItem.signers?.length) {
    wizardData.signers = JSON.parse(JSON.stringify(editItem.signers))
  }
  if (editItem.document) {
    if (editItem.document.content !== undefined)
      wizardData.document.content = editItem.document.content
    if (editItem.document.fields !== undefined)
      wizardData.document.fields = JSON.parse(JSON.stringify(editItem.document.fields))
    if (editItem.document.file !== undefined) wizardData.document.file = editItem.document.file
  }
  if (editItem.sequentialSend !== undefined) wizardData.sequentialSend = editItem.sequentialSend
  if (editItem.enabled !== undefined) wizardData.enabled = editItem.enabled
}

onMounted(() => applyEditItem(props.editItem))

watch(
  () => props.editItem,
  (editItem) => {
    if (editItem) applyEditItem(editItem)
  },
  { deep: true }
)
</script>

<style scoped></style>
