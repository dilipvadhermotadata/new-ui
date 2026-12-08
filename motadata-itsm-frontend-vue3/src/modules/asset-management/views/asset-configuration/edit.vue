<template>
  <FlotoFixedView>
    <div class="flex flex-col h-full">
      <!-- Fixed Header Section -->
      <div v-if="assetConfiguration" class="flex-shrink-0">
        <MRow :gutter="0" class="px-4">
          <MCol :size="10">
            <FlotoPageHeader
              use-divider
              :back-link="
                getModuleRoute('asset-management', 'asset-configuration-view', {
                  params: { id: assetConfiguration.id },
                })
              "
              :title="t('edit_usb_configuration_deployment')"
            >
              <template #after-title>
                <div class="inline-flex justify-end">
                  <MButton
                    id="edit-btn"
                    variant="primary"
                    :loading="processing"
                    type="submit"
                    class="mx-1"
                    @click="submitForm"
                  >
                    {{ tc('edit') }}
                  </MButton>
                  <FlotoLink
                    id="cancel-btn"
                    :to="
                      getModuleRoute('asset-management', 'asset-configuration-view', {
                        params: { id: assetConfiguration.id },
                      })
                    "
                    as-button
                    variant="default"
                    class="mx-1"
                  >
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
          <MRow :gutter="0" class="px-4">
            <MCol :size="10">
              <FlotoContentLoader :loading="loading" class="h-full flex flex-col">
                <AssetConfigurationForm
                  ref="formRef"
                  :default-value="assetConfiguration"
                  :module-name="moduleName"
                  @submit="handleFormSubmitted"
                />
              </FlotoContentLoader>
            </MCol>
          </MRow>
        </FlotoScrollView>
      </div>
    </div>
  </FlotoFixedView>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import constants from '@/constants'
import { useModules } from '@/composables/useModules'
import AssetConfigurationForm from '../../components/asset-configuration/asset-configuration-form.vue'
import { getApi, updateApi } from '@/modules/remote-deployment/remote-deployment-api'

defineOptions({ name: 'EditAssetConfiguration' })

const { t, tc } = useI18n()
const route = useRoute()
const router = useRouter()
const { getModuleRoute } = useModules()

const moduleName = route.params.configType || constants.ASSET_CONFIGURATION
const processing = ref(false)
const loading = ref(true)
const assetConfiguration = ref({})
const formRef = ref(null)

onMounted(() => {
  if (route.params.id && moduleName) {
    getApi(route.params.id, moduleName).then(
      (data) => {
        assetConfiguration.value = data
        loading.value = false
      },
      () => router.replace({ name: '404' })
    )
  }
})

const submitForm = () => {
  formRef.value.submit()
}

const handleFormSubmitted = (data) => {
  processing.value = true
  const obj = {}
  return updateApi(
    {
      ...data,
      configuration: (obj.configuration = (data.usbConfigItems || []).map((item) => ({
        configId: item.id,
      }))),
    },
    moduleName
  )
    .then((data) => {
      router.push(
        getModuleRoute('asset-management', 'asset-configuration-view', {
          params: {
            id: data.id,
          },
        })
      )
    })
    .finally(() => (processing.value = false))
}
</script>
