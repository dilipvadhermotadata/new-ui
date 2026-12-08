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
              :title="t('value_print_template', { value: tc('edit') })"
            >
              <template #after-title>
                <div class="inline-flex justify-end">
                  <MButton id="update-btn" type="submit" :loading="processing" @click="submitForm">
                    {{ tc('update') }}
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
              v-if="defaultTemplate.id"
              ref="formRef"
              :default-value="defaultTemplate"
              :module-name="moduleNameVal"
              :parent-id="defaultTemplate.parentId"
              :asset-movement-model="assetMovementModel"
              @save="handleSavePrintTemplate"
            />
          </FlotoContentLoader>
        </FlotoScrollView>
      </div>
    </div>
  </FlotoFixedView>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import { useModules } from '@/composables/useModules'
import { getPrintTemplateApi, updatePrintTemplateApi } from '../print-template-api'
import PrintTemplateForm from '../components/print-template-form.vue'
import { assetMovementTypeOptions } from '../../asset-management/helpers/option-map'
import Constants from '@/constants'

defineOptions({ name: 'EditPrintTemplate' })

const route = useRoute()
const router = useRouter()
const { getModuleRoute } = useModules()
const { t, tc } = useI18n()

const historyState = window.history.state || {}
const moduleNameVal = route.query.type || route.params.moduleName
const assetMovementModel = assetMovementTypeOptions().some((item) => item.value === moduleNameVal)

const formRef = ref(null)
const loading = ref(true)
const processing = ref(false)
const defaultTemplate = ref({
  moduleName: moduleNameVal,
})

const backRoute = computed(() => {
  if (moduleNameVal === Constants.SERVICE_CATALOG) {
    return getModuleRoute('service-catalog', 'edit', {
      params: { id: defaultTemplate.value.parentId },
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
    state: { moduleName: historyState.moduleName || moduleNameVal },
  })
})

// created logic
getPrintTemplate(route.params.id)

function getPrintTemplate(id) {
  getPrintTemplateApi(id).then((data) => {
    defaultTemplate.value = data
    loading.value = false
  })
}

function handleSavePrintTemplate(template) {
  processing.value = true
  return updatePrintTemplateApi(template)
    .then(() => {
      router.push(backRoute.value)
    })
    .catch(() => (processing.value = false))
}

function submitForm() {
  formRef.value?.submit()
}
</script>
