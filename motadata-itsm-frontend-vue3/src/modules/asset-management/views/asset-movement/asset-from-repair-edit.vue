<template>
  <FlotoFixedView>
    <div class="flex flex-col h-full">
      <div class="flex-shrink-0">
        <MRow :gutter="0" class="px-4">
          <MCol :size="8">
            <FlotoPageHeader
              v-if="defaultAssetMovement"
              use-divider
              :back-link="
                modulesStore.getModuleRoute('asset-management', 'movement-view', {
                  params: {
                    id: (defaultAssetMovement || {}).id,
                  },
                })
              "
              :title="
                defaultAssetMovement &&
                defaultAssetMovement.name &&
                defaultAssetMovement.movementType &&
                `${tc('edit')} ${defaultAssetMovement.name} : ${tc(
                  defaultAssetMovement.movementType
                )}`
              "
            >
              <template #after-title>
                <div class="inline-flex justify-end">
                  <MButton id="update-btn" :loading="processing" type="submit" @click="submitForm">
                    {{ t('update') }}
                  </MButton>
                  <FlotoLink
                    id="cancel-btn"
                    :to="
                      modulesStore.getModuleRoute('asset-management', 'movement-view', {
                        params: {
                          id: (defaultAssetMovement || {}).id,
                        },
                      })
                    "
                    as-button
                    variant="default"
                    class="ml-4"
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
                  v-if="defaultAssetMovement.id"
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
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import AssetMovementForm from '../../components/asset-movement/asset-movement-form.vue'
import { getMovementApi, updateMovementApi } from '../../api/asset-movement-api'
import { useModulesStore } from '@/state/modulesStore'

defineOptions({
  name: 'AssetFromRepairEdit',
})

// Composables
const route = useRoute()
const router = useRouter()
const { t, tc } = useI18n()
const modulesStore = useModulesStore()

// Reactive state
const formRef = ref(null)
const processing = ref(false)
const defaultAssetMovement = ref({})

// Lifecycle
onMounted(() => {
  getMovementApi(route.params.id).then(
    (data) => {
      defaultAssetMovement.value = data
    },
    () => router.replace({ name: '404' })
  )
})

// Methods
const submitForm = () => {
  formRef.value.submit()
}

const handleFormSubmitted = (movement) => {
  processing.value = true
  return updateMovementApi(movement)
    .then((data) => {
      router.push(
        modulesStore.getModuleRoute('asset-management', 'movement-view', {
          params: {
            id: data.id,
          },
        })
      )
    })
    .finally(() => (processing.value = false))
}
</script>
