<template>
  <FlotoFixedView>
    <div class="flex flex-col h-full">
      <div class="flex-shrink-0">
        <MRow :gutter="0" class="px-4">
          <MCol :size="8">
            <FlotoPageHeader
              use-divider
              :use-padding="false"
              :back-link="modulesStore.getModuleRoute('asset-management', 'asset-movement')"
              :title="t('create_asset_movement_request')"
            >
              <template #after-title>
                <div class="inline-flex justify-end">
                  <MButton
                    id="saveas-draft-btn"
                    :loading="!publish && processing"
                    type="submit"
                    @click="submitAsDraftForm"
                  >
                    {{ t('save_as_draft') }}
                  </MButton>
                  <MButton
                    id="create-btn"
                    :loading="publish && processing"
                    type="submit"
                    @click="submitForm"
                  >
                    {{ t('create') }}
                  </MButton>
                  <FlotoLink
                    id="cancel-btn"
                    :to="modulesStore.getModuleRoute('asset-management', 'asset-movement')"
                    as-button
                    variant="default"
                  >
                    {{ t('cancel') }}
                  </FlotoLink>
                </div>
              </template>
            </FlotoPageHeader>
          </MCol>
        </MRow>
      </div>
      <div class="flex-1 min-h-0">
        <FlotoScrollView class="h-full">
          <div class="flex flex-col h-full">
            <MRow :gutter="0" class="px-4 flex-1">
              <MCol :size="8">
                <AssetMovementForm
                  ref="formRef"
                  :default-value="defaultAssetMovement"
                  :hidden-columns="[
                    'assetTypeId',
                    'statusId',
                    'inWarranty',
                    'barCode',
                    'repairType',
                    'warrantyCovered',
                    'replaced',
                    'replaceBy',
                    'referenceNumber',
                    'expectedDate',
                    'remarks',
                    'assetCondition',
                  ]"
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
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import AssetMovementForm from '../../components/asset-movement/asset-movement-form.vue'
import { createAssetMovementApi } from '../../api/asset-movement-api'
import { useModulesStore } from '@/state/modulesStore'

defineOptions({
  name: 'AssetTransferCreate',
})

// Composables
const router = useRouter()
const { t } = useI18n()
const modulesStore = useModulesStore()

// Static data
const defaultAssetMovement = {
  movementType: 'asset_transfer',
  address: {},
}

// Reactive state
const formRef = ref(null)
const processing = ref(false)
const publish = ref(false)

// Methods
const submitForm = () => {
  publish.value = true
  formRef.value.submit()
}

const submitAsDraftForm = () => {
  publish.value = false
  formRef.value.submit()
}

const handleFormSubmitted = (movement) => {
  processing.value = true
  return createAssetMovementApi({ ...movement, draft: !publish.value })
    .then((data) => {
      router.push(
        modulesStore.getModuleRoute('asset-management', 'movement-view', {
          params: { id: data.id },
        })
      )
    })
    .finally(() => (processing.value = false))
}
</script>
