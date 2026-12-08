<template>
  <FlotoFixedView>
    <div class="flex flex-col h-full">
      <!-- Fixed Header Section -->
      <div class="flex-shrink-0">
        <MRow :gutter="0">
          <MCol :size="8">
            <FlotoPageHeader use-divider :back-link="backLink" :title="t('add_asset')">
              <template #after-title>
                <div class="inline-flex justify-end">
                  <MButton id="add-btn" :loading="processing" type="submit" @click="submitForm">
                    {{ t('add') }}
                  </MButton>
                  <FlotoLink id="cancel-btn" :to="backLink" as-button variant="default">
                    {{ t('cancel') }}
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
          <div class="flex flex-col h-full">
            <MRow :gutter="0" class="px-2 flex-1">
              <MCol :size="8">
                <FormHelperProvider>
                  <AssetForm
                    ref="formRef"
                    :module-name="Constants.ASSET"
                    with-submit
                    apply-form-rules
                    :default-value="defaultAsset"
                    @submit="handleFormSubmitted"
                  />
                </FormHelperProvider>
              </MCol>
            </MRow>
          </div>
        </FlotoScrollView>
      </div>
    </div>
  </FlotoFixedView>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
import FormHelperProvider from '@components/form-helper/form-helper-provider.vue'
import AssetForm from '../components/asset-form.vue'
import { createApi } from '../asset-api'
import { usePageMethods } from '@/state/page/helpers'
import { usePreferenceStore } from '@/state/preference/preferenceStore'
import { useModulesStore } from '@/state/modulesStore'
import { useInitFormStores } from '@/composables/useInitFormStores'

defineOptions({
  name: 'CreateAsset',
})

// Composables
const router = useRouter()
const { t, tc } = useI18n()
const pageMethods = usePageMethods()
const preferenceStore = usePreferenceStore()
const modulesStore = useModulesStore()
const initFormStores = useInitFormStores()

// Template refs
const formRef = ref(null)

// Reactive data
const processing = ref(false)
const defaultAsset = {}

// Initialize form stores (loads all picker data)
onMounted(async () => {
  await initFormStores(Constants.ASSET)
})

// Computed properties
const myAllowedModules = computed(() => preferenceStore.myAllowedModules)

const backLink = computed(() => {
  let availableModuleName
  if (myAllowedModules.value.indexOf('asset.hardware_software_asset') >= 0) {
    availableModuleName = Constants.ASSET_HARDWARE
  } else if (myAllowedModules.value.indexOf('asset.non_it_asset') >= 0) {
    availableModuleName = Constants.ASSET_NON_IT
  } else if (myAllowedModules.value.indexOf('asset.consumable_asset') >= 0) {
    availableModuleName = Constants.ASSET_CONSUMABLE
  }
  if (availableModuleName) {
    return modulesStore.getModuleRoute('asset', undefined, {
      params: { assetType: availableModuleName },
    })
  }
  return {}
})

// Methods
const submitForm = () => {
  formRef.value?.submit()
}

const handleFormSubmitted = (asset) => {
  processing.value = true
  return createApi(Constants.ASSET, asset)
    .then((data) => {
      pageMethods[`${data.model}PageReset`]()
      router.push(
        modulesStore.getModuleRoute('asset', 'view', {
          params: {
            id: data.id,
            assetType: data.model,
          },
        })
      )
    })
    .finally(() => (processing.value = false))
}
</script>
