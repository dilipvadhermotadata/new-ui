<template>
  <FlotoFixedView class="bg-white">
    <div class="template-builder-page h-full w-full flex flex-col">
      <DigitalSignatureWizard
        v-if="!loading"
        :edit-item="templateData"
        :module="module"
        @cancel="handleCancel"
        @save="handleSave"
      />
      <div v-else class="h-full w-full flex items-center justify-center">
        <MLoader size="large" />
      </div>
    </div>
  </FlotoFixedView>
</template>

<script setup>
import { ref, onMounted, watch, computed } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import DigitalSignatureWizard from '../components/wizard/digital-signature-wizard.vue'
import { getTemplateByIdApi, saveTemplateApi, updateTemplateApi } from '../digital-signature-api'
import { parseFullPreviewHtml } from '@/data/digital-signature.js'

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const module = computed(() => window.history.state?.module ?? 'request')
const templateId = computed(() => route.params?.id ?? null)
const cloningId = ref(window.history.state?.cloningId ?? null)

const loading = ref(false)
const templateData = ref(null)

function normalizeTemplateForWizard(item) {
  if (!item) return null
  const t = { ...item }
  if (!t.signers?.length) {
    t.signers = [
      {
        id: String(Date.now()),
        type: 'ExternalUserSignerConfig',
        anchorString: 'signature_1',
        order: 1,
        role: 'Signer 1',
        signerAlias: 'Signer 1',
        name: '',
        email: '',
        expanded: true,
      },
    ]
  } else {
    // Ensure each signer has a unique id
    const now = Date.now()
    const seenIds = new Set()
    t.signers = t.signers.map((s, i) => {
      let id = s.id
      if (id == null || id === '' || seenIds.has(id)) {
        id = `${now}_${i}`
      }
      seenIds.add(id)
      return { ...s, id }
    })
  }
  const doc = t.document || {}
  if (!Array.isArray(doc.fields)) doc.fields = []
  let content = doc.content ?? ''
  const parsed = parseFullPreviewHtml(content)
  if (parsed) {
    if (parsed.bodyContent) content = parsed.bodyContent
    if (parsed.fields?.length) doc.fields = parsed.fields
  }
  if (!content?.trim())
    content = '<p>Document content</p><p>Add signature fields from the left panel.</p>'
  t.document = { file: doc.file ?? null, ...doc, content, fields: doc.fields }
  return t
}

const fetchTemplateById = async () => {
  const id = templateId.value
  if (!id) return
  loading.value = true
  try {
    const template = await getTemplateByIdApi(id)
    templateData.value = template ? normalizeTemplateForWizard(template) : null
  } catch {
    templateData.value = null
  } finally {
    loading.value = false
  }
}

watch(
  templateId,
  (newId) => {
    if (newId) {
      fetchTemplateById()
    } else {
      templateData.value = null
    }
  },
  { immediate: false }
)

const fetchCloningData = async () => {
  if (!cloningId.value) return
  loading.value = true
  try {
    const template = await getTemplateByIdApi(cloningId.value)
    if (template) {
      const clonedName = t('copy_of_name', { name: template.name })
      const cloned = normalizeTemplateForWizard({
        ...template,
        id: undefined,
        name: clonedName,
        details: {
          ...(template.details || {}),
          id: undefined,
          name: clonedName,
        },
      })
      templateData.value = cloned
    }
  } catch {
    templateData.value = null
  } finally {
    loading.value = false
  }
}

const handleSave = async (data) => {
  try {
    if (templateId.value) {
      const id = templateId.value
      const idAsNumber = Number(id)
      await updateTemplateApi({
        id: Number.isNaN(idAsNumber) ? id : idAsNumber,
        ...data,
      })
    } else {
      await saveTemplateApi(data)
    }
    const savedModule = data.details?.module ?? module.value
    router.push({
      name: 'digital-signature-provider',
      query: { tab: 'template' },
      state: { module: savedModule },
    })
  } catch {
    // Save failed; user stays on page
  }
}

const handleCancel = () => {
  router.push({
    name: 'digital-signature-provider',
    query: { tab: 'template' },
  })
}

onMounted(() => {
  if (templateId.value) {
    fetchTemplateById()
  } else if (cloningId.value) {
    fetchCloningData()
  }
})
</script>
