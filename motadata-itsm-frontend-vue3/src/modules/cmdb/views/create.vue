<template>
  <FlotoFixedView>
    <div class="flex flex-col h-full">
      <!-- Fixed Header Section -->
      <div class="flex-shrink-0">
        <MRow :gutter="0">
          <MCol :size="8">
            <FlotoPageHeader use-divider :back-link="backLink" :title="`${t('add_ci')}`">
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
                <AssetForm
                  ref="formRef"
                  :module-name="constants.CMDB"
                  :default-value="defaultAsset"
                  @submit="handleFormSubmitted"
                />
              </MCol>
            </MRow>
          </div>
        </FlotoScrollView>
      </div>
    </div>
  </FlotoFixedView>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { usePageMethods } from '@state/page/helpers'
import { usePreferenceComputed } from '@state/preference/helpers'
import { useModulesStore } from '@state/modulesStore'
import AssetForm from '@/modules/asset/components/asset-form.vue'
import { createApi } from '@/modules/asset/asset-api'
import { assetTypeRest } from '@/modules/asset/helpers/asset-type'
import { useI18n } from '@/composables/useI18n'
import constants from '@constants'
defineOptions({
  name: 'CreateCi',
})

// Composables
const router = useRouter()
const modulesStore = useModulesStore()
const pageMethods = usePageMethods()
const preferenceComputed = usePreferenceComputed()

// Refs
const formRef = ref(null)
const processing = ref(false)

// Data
const defaultAsset = {}
const { t, tc } = useI18n()
// Computed properties
const backLink = computed(() => {
  return modulesStore.getModuleRoute('cmdb', '', {
    params: { ciType: constants.CMDB },
  })
})

// Methods
const submitForm = () => {
  formRef.value.submit()
}

const handleFormSubmitted = (ci) => {
  processing.value = true
  return createApi(constants.CMDB, {
    ...ci,
    type: assetTypeRest.CMDB,
  })
    .then((data) => {
      pageMethods.cmdbPageReset()
      router.push(
        modulesStore.getModuleRoute('cmdb', 'view', {
          params: { id: data.id, ciType: constants.CMDB },
        })
      )
    })
    .finally(() => (processing.value = false))
}
</script>
