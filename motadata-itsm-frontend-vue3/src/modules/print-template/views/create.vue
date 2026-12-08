<template>
  <FlotoFixedView>
    <div class="flex flex-col h-full">
      <!-- Fixed Header Section -->
      <div class="flex-shrink-0">
        <MRow :gutter="0" class="px-4">
          <MCol :size="8">
            <FlotoPageHeader
              use-divider
              :use-padding="false"
              :back-link="backRoute"
              :title="t('value_print_template', { value: tc('create') })"
            >
              <template #after-title>
                <div class="inline-flex justify-end">
                  <MButton id="create-btn" type="submit" :loading="processing" @click="submitForm">
                    {{ tc('create') }}
                  </MButton>
                  <FlotoLink
                    id="cancel-btn"
                    :to="backRoute"
                    as-button
                    variant="default"
                    class="mx-1"
                  >
                    {{ tc('cancel') }}
                  </FlotoLink>
                </div>
              </template>
            </FlotoPageHeader>
          </MCol>
        </MRow>
      </div>

      <!-- Scrollable Content Section -->
      <div class="flex-1 min-h-0">
        <FlotoScrollView class="h-full">
          <FlotoContentLoader :loading="loading" skeleton="form" class="flex flex-col h-full">
            <PrintTemplateForm
              v-if="!loading"
              ref="formRef"
              :key="renderCount"
              :default-value="defaultTemplate"
              :module-name="moduleNameVal"
              :parent-id="parentId || Number(route.query.parentResourceId)"
              :asset-movement-model="assetMovementModel"
              @save="handleSaveTemplate"
            />
          </FlotoContentLoader>
        </FlotoScrollView>
      </div>
    </div>
  </FlotoFixedView>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useRoute, useRouter } from 'vue-router'
import { useModules } from '@/composables/useModules'
import { createPrintTemplateApi, getPrintTemplateApi } from '../print-template-api'
import PrintTemplateForm from '../components/print-template-form.vue'
import { assetMovementTypeOptions } from '../../asset-management/helpers/option-map'
import Constants from '@/constants'

defineOptions({ name: 'PrintTemplateCreate' })

const props = defineProps({
  parentId: {
    type: Number,
    default: undefined,
  },
})

const { t, tc } = useI18n()
const route = useRoute()
const router = useRouter()
const { getModuleRoute } = useModules()

const historyState = window.history.state || {}
const moduleNameVal = route.query.type || historyState.moduleName
const assetMovementModel = assetMovementTypeOptions().some((item) => item.value === moduleNameVal)

const formRef = ref(null)
const loading = ref(true)
const processing = ref(false)
const renderCount = ref(1)

function submitForm() {
  formRef.value?.submit()
}

const defaultTemplate = ref({
  moduleName: moduleNameVal,
  ...(assetMovementModel
    ? {
        movementType: moduleNameVal,
      }
    : {}),
  ...([Constants.REQUEST, Constants.SERVICE_CATALOG].includes(moduleNameVal)
    ? { visibility: historyState.moduleName || 'technician_portal' }
    : {}),
})

const backRoute = computed(() => {
  if (moduleNameVal === Constants.SERVICE_CATALOG) {
    return getModuleRoute('service-catalog', 'edit', {
      params: { id: props.parentId || Number(route.query.parentResourceId) },
      query: { tabName: 'print_template' },
      state: { moduleName: defaultTemplate.value.visibility },
    })
  }
  return getModuleRoute('print-template', '', {
    query: {
      type:
        [
          Constants.ASSET_HARDWARE,
          Constants.ASSET_SOFTWARE,
          Constants.ASSET_NON_IT,
          Constants.ASSET_CONSUMABLE,
        ].indexOf(moduleNameVal) >= 0
          ? Constants.ASSET
          : assetMovementModel
            ? Constants.ASSET_MOVEMENT
            : moduleNameVal,
    },
    state: {
      moduleName:
        moduleNameVal === Constants.REQUEST
          ? defaultTemplate.value.visibility || 'technician_portal'
          : historyState.moduleName || moduleNameVal,
    },
  })
})

// created logic
if (historyState.cloningId) {
  getCloningItemData()
} else {
  loading.value = false
}

function getCloningItemData() {
  return getPrintTemplateApi(historyState.cloningId).then((data) => {
    defaultTemplate.value = {
      ...data,
      id: undefined,
      name: `${t('copy_of')} ${data.name}`,
      enabled: false,
      primary: false,
    }
    loading.value = false
    renderCount.value++
  })
}

function handleSaveTemplate(template) {
  processing.value = true
  const modName = template.moduleName || moduleNameVal
  return createPrintTemplateApi(
    assetMovementModel ? Constants.ASSET_MOVEMENT : modName,
    {
      ...template,
    },
    moduleNameVal === Constants.SERVICE_CATALOG
      ? {
          serviceCatalogId: props.parentId || Number(route.query.parentResourceId),
        }
      : {}
  )
    .then(() => {
      // Land on the portal tab the template was actually saved under, which can
      // differ from the seeded default if the user switched the radio.
      router.push(
        [Constants.SERVICE_CATALOG, Constants.REQUEST].includes(moduleNameVal)
          ? { ...backRoute.value, state: { moduleName: template.visibility } }
          : backRoute.value
      )
    })
    .catch(() => (processing.value = false))
}
</script>
