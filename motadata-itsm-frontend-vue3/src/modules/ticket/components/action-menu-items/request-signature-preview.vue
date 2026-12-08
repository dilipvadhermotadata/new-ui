<template>
  <FlotoDrawer
    :open="actualShow"
    width="100%"
    class="request-signature-preview-drawer"
    :scrolled-content="false"
    @hide="handleClose"
  >
    <template #title>
      {{ t('digital_signature_template') }}
    </template>

    <template #actions="{ hide }">
      <div class="flex items-center justify-end gap-2">
        <MButton variant="default" @click="hide">
          {{ t('cancel') }}
        </MButton>
        <MButton variant="primary" :loading="sending" @click="handleSend">
          {{ t('send') }}
        </MButton>
      </div>
    </template>

    <div class="request-signature-preview h-full flex flex-col overflow-hidden">
      <div class="flex-1 min-h-0 flex flex-nowrap">
        <!-- Left column: Choose template + Signers -->
        <div class="shrink-0 border-r border-neutral-lighter flex flex-col overflow-hidden">
          <div class="border-b pb-2 pr-2 border-neutral-lighter">
            <FlotoFormItem
              ref="templateFormItem"
              :validation-label="t('template')"
              rules="required"
              v-model="selectedTemplateId"
            >
              <template #label>
                <h6 class="font-semibold text-neutral-regular mb-2">
                  {{ t('choose_template') }}
                  <span class="text-error">*</span>
                </h6>
              </template>
              <FlotoDropdownPicker
                v-model="selectedTemplateId"
                as-input
                searchable
                :placeholder="t('select_template')"
                :options="templatePickerOptions"
                allow-clear
                class="w-full"
                @update:model-value="onTemplateChange"
              />
            </FlotoFormItem>
          </div>

          <div class="flex-1 min-h-0 flex flex-col overflow-hidden pb-2 pr-2 pt-2">
            <div class="mb-2">
              <h6 class="text-neutral-regular text-sm mb-0">
                {{ t('signers') }}
              </h6>
              <p class="text-neutral-light">
                {{ t('add_details_of_remaining_signers') }}
              </p>
            </div>
            <div class="flex-1 min-h-0 overflow-hidden">
              <FlotoScrollView class="h-full">
                <DocumentSignersList
                  :module="moduleForSigners"
                  :resource-id="props.moduleName === constants.SERVICE_CATALOG ? props.resourceId : undefined"
                  :signers="signers"
                  :sequential-send="sequentialSend"
                  :active-signer-id="activeSignerId"
                  :open-signer-panel-key="openSignerPanelKey"
                  :signer-options="signerOptions"
                  :is-preview="true"
                  @update:signers="signers = $event"
                  @update:activeSignerId="activeSignerId = $event"
                  @update:openSignerPanelKey="openSignerPanelKey = $event"
                />
              </FlotoScrollView>
            </div>
          </div>
          <div class="border-t border-neutral-lighter px-2 py-4">
            <p class="text-sm text-neutral-light">
              {{ t('document_sent_to_each_signer_after_previous_signs') }}
            </p>
          </div>
        </div>

        <!-- Right column: Document Preview -->
        <div class="flex-1 min-w-0 flex flex-col overflow-hidden">
          <div class="flex-shrink-0 px-4 py-3">
            <h5 class="font-normal text-neutral-regular">
              {{ t('document_preview') }}
            </h5>
          </div>
          <div class="flex-1 min-h-0 overflow-hidden">
            <div
              v-if="loadingPreview"
              class="h-full flex items-center justify-center text-neutral-light"
            >
              <MIcon name="spinner-third" class="fa-spin text-primary mr-2" />
              <span class="text-sm">{{ t('loading') }}...</span>
            </div>
            <PdfPreview
              v-else-if="previewContent"
              ref="pdfPreviewRef"
              :content="previewContent"
              :zoom="zoom"
              :is-preview="true"
              :fields="normalizedFieldsForPreview"
              :insert-signature-as-html="false"
              :content-only-for-export="contentOnlyForExport"
              class="h-full w-full"
            />
            <div v-else class="h-full flex items-center justify-center text-neutral-light text-sm">
              {{ t('select_template_to_preview') }}
            </div>
          </div>
        </div>
      </div>
    </div>
  </FlotoDrawer>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useNotifications } from '@/composables/useNotifications'
import PdfPreview from '@/modules/digital-signature/components/pdf-preview.vue'
import DocumentSignersList from '@/modules/digital-signature/components/document-signers-list.vue'
import {
  searchTemplatesApi,
  getTemplatePreviewApi,
  sendSignatureRequestApi,
} from '@/modules/digital-signature/digital-signature-api'
import { parseFullPreviewHtml, buildFieldsFromSignerTabConfigs } from '@/data/digital-signature.js'
import {
  buildFlatQualificationStructure,
  buildRelationalQualificationStructure,
} from '@/data/qualification'
import constants from '@/constants'
import { useI18n } from '@/composables/useI18n'

const SIGNER_COLOR = 'var(--neutral-light)'
const ZOOM_DEFAULT = 85

const props = defineProps({
  show: { type: Boolean, default: false },
  moduleName: { type: String, default: 'request' },
  resourceId: { type: [String, Number], default: null },
  resourceName: { type: String, default: '' },
  serviceCatalogId: { type: [String, Number], default: null },
})

const emit = defineEmits(['update:show', 'signature-sent'])

const { t } = useI18n()
const { errorNotification } = useNotifications()

const actualShow = computed({
  get: () => props.show,
  set: (v) => emit('update:show', v),
})

const templateOptions = ref([])

const templatePickerOptions = computed(() =>
  (templateOptions.value || []).map((t) => ({
    key: t.id,
    label: t.name || String(t.id),
  }))
)

const selectedTemplateId = ref(null)
const templateFormItem = ref(null)
const loadingTemplates = ref(false)
const loadingPreview = ref(false)
const selectedTemplate = ref(null)
const signers = ref([])
const previewContent = ref('')
const previewFields = ref([])
const sequentialSend = ref(true)
const activeSignerId = ref(null)
const openSignerPanelKey = ref(null)
const signerOptions = ref([])
const sending = ref(false)
const zoom = ref(ZOOM_DEFAULT)
const pdfPreviewRef = ref(null)
const contentOnlyForExport = ref(false)

const moduleForSigners = computed(() => {
  const m = props.moduleName || 'request'
  return m.toLowerCase().replace(/_/g, '-')
})

function getTemplateSearchQualifications() {
  const quals = [buildRelationalQualificationStructure('enabled', 'equal', true, 'boolean', 'db')]
  // Restrict to the selected service request's own template — otherwise every
  if (props.serviceCatalogId) {
    quals.push(
      buildRelationalQualificationStructure(
        'serviceCatalogId',
        'equal',
        props.serviceCatalogId,
        'long',
        'db'
      )
    )
  }
  const qualifications = buildFlatQualificationStructure(quals)
  return { ...qualifications, module: props.moduleName || constants.REQUEST }
}

function normalizeTemplateForPreview(item) {
  if (!item) return
  const doc = item.document || {}
  let content = doc.content ?? ''
  const parsed = parseFullPreviewHtml(content)
  if (parsed) {
    if (parsed.bodyContent) content = parsed.bodyContent
    if (parsed.fields?.length) previewFields.value = parsed.fields
    else previewFields.value = doc.fields ?? []
  } else {
    previewFields.value = doc.fields ?? []
  }
  previewContent.value = content || '<p></p>'
  const list = item.signers ?? []
  if (list.length) {
    signers.value = list.map((s, i) => ({
      ...s,
      id: s.id ?? `signer-${i}-${Date.now()}`,
      order: s.order ?? s.signingOrder ?? i + 1,
      anchorString: s.anchorString ?? `signature_${i + 1}`,
      role: s.role ?? `Signer ${s.signingOrder ?? i + 1}`,
      signerAlias:
        s.signerAlias || s.name || s.signerName || s.role || `Signer ${s.signingOrder ?? i + 1}`,
      name: s.name ?? s.signerName ?? '',
      email: s.email ?? s.signerEmail ?? '',
      expanded: i === 0,
    }))
    const fieldsFromSignerTabConfigs = buildFieldsFromSignerTabConfigs(signers.value)
    if (fieldsFromSignerTabConfigs.length > 0) {
      previewFields.value = fieldsFromSignerTabConfigs
    }
    activeSignerId.value = signers.value[0]?.id ?? null
    openSignerPanelKey.value = signers.value[0]?.id ?? null
  } else {
    signers.value = [
      {
        id: String(Date.now()),
        type: 'ExternalUserSignerConfig',
        anchorString: 'signature_1',
        order: 1,
        role: 'Signer 1',
        name: '',
        email: '',
        expanded: true,
      },
    ]
    activeSignerId.value = signers.value[0].id
    openSignerPanelKey.value = signers.value[0].id
  }
  sequentialSend.value = item.sequentialSend !== false
}

const normalizedFieldsForPreview = computed(() => {
  const fields = previewFields.value || []
  return fields.map((f, index) => ({
    ...f,
    id: f.id ?? `field-${index}-${f.signerId ?? ''}`,
    pageIndex: f.pageIndex ?? 0,
    signerName: f.signerName ?? f.signerRole ?? 'Signer',
    signerColor: f.signerColor ?? SIGNER_COLOR,
    width: f.width ?? 150,
    height: f.height ?? 60,
  }))
})

async function loadTemplates() {
  loadingTemplates.value = true
  try {
    const qualifications = getTemplateSearchQualifications()
    const res = await searchTemplatesApi(qualifications, 100, 0)
    templateOptions.value = res?.items ?? []
  } catch {
    templateOptions.value = []
  } finally {
    loadingTemplates.value = false
  }
}

async function onTemplateChange(templateId) {
  if (templateId == null || templateId === '') {
    selectedTemplate.value = null
    previewContent.value = ''
    previewFields.value = []
    signers.value = []
    return
  }
  const refId = props.resourceId
  const rawModule = props.moduleName || constants.REQUEST
  // Service catalog requests use the `request` module segment in the preview path
  const module = rawModule === constants.SERVICE_CATALOG ? constants.REQUEST : rawModule
  if (refId == null || refId === '') {
    previewContent.value = ''
    previewFields.value = []
    signers.value = []
    return
  }
  loadingPreview.value = true
  try {
    const preview = await getTemplatePreviewApi(module, refId, templateId)
    selectedTemplate.value = preview ?? null
    if (preview) {
      normalizeTemplateForPreview(preview)
    } else {
      previewContent.value = ''
      previewFields.value = []
      signers.value = []
    }
  } catch {
    previewContent.value = ''
    previewFields.value = []
    signers.value = []
  } finally {
    loadingPreview.value = false
  }
}

function resetState() {
  selectedTemplateId.value = null
  selectedTemplate.value = null
  previewContent.value = ''
  previewFields.value = []
  signers.value = []
  activeSignerId.value = null
  openSignerPanelKey.value = null
  sequentialSend.value = true
  zoom.value = ZOOM_DEFAULT
}

function handleClose() {
  resetState()
  emit('update:show', false)
}

async function handleSend() {
  const { valid } = await templateFormItem.value.validate()
  if (!valid || !selectedTemplate.value) {
    return
  }
  const list = signers.value || []
  if (!list.length) {
    errorNotification({
      description: t('add_details_of_remaining_signers'),
    })
    return
  }

  // Validate that all signers have required fields
  const allFilled = list.every(
    (s) => s && s.name && String(s.name).trim() && s.email && String(s.email).trim()
  )
  if (!allFilled) {
    errorNotification({
      description: t('add_details_of_remaining_signers'),
    })
    return
  }

  // Validate that signer emails are unique
  const seenEmails = new Set()
  for (const s of list) {
    const email = String(s.email || '')
      .trim()
      .toLowerCase()
    if (!email) continue
    if (seenEmails.has(email)) {
      errorNotification({
        description: t('signer_email_addresses_must_be_unique'),
      })
      return
    }
    seenEmails.add(email)
  }

  const refId = props.resourceId ?? selectedTemplate.value.refId
  const module = props.moduleName === constants.SERVICE_CATALOG ? constants.REQUEST : props.moduleName || constants.REQUEST
  if (refId == null || refId === '') return
  sending.value = true
  try {
    await sendSignatureRequestApi(module, refId, {
      template: selectedTemplate.value,
      signers: signers.value,
      sequentialSend: sequentialSend.value,
      templateConfigId: selectedTemplateId.value,
    })
    handleClose()
    emit('signature-sent')
  } finally {
    sending.value = false
  }
}

watch(
  () => props.show,
  (visible) => {
    if (visible) {
      loadTemplates()
    }
  }
)
</script>
