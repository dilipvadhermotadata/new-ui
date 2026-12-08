<template>
  <FlotoFixedView>
    <div class="flex flex-col h-full">
      <!-- Fixed Header Section -->
      <div class="flex-shrink-0">
        <MRow :gutter="0" class="px-4">
          <MCol :size="10">
            <FlotoPageHeader
              use-divider
              :use-padding="false"
              :back-link="
                getModuleRoute('asset-management', 'asset-configuration', {
                  query: { configType: moduleName },
                })
              "
              :title="t('create_usb_configuration_deployment')"
            >
              <template #after-title>
                <div class="inline-flex justify-end">
                  <MButton id="create-btn" :loading="processing" type="submit" @click="submitForm">
                    {{ tc('create') }}
                  </MButton>
                  <FlotoLink
                    id="cancel-btn"
                    :to="
                      getModuleRoute('asset-management', 'asset-configuration', {
                        query: { configType: moduleName },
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
                  :module-name="moduleName"
                  :default-value="defaultUsbConfiguration"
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
import { ref, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import constants from '@/constants'
import { useModules } from '@/composables/useModules'
import AssetConfigurationForm from '../../components/asset-configuration/asset-configuration-form.vue'
import { createApi, getApi } from '@/modules/remote-deployment/remote-deployment-api'

defineOptions({ name: 'CreateAssetConfiguration' })

const { t, tc } = useI18n()
const route = useRoute()
const router = useRouter()
const { getModuleRoute } = useModules()

const moduleName = constants.ASSET_CONFIGURATION
const loading = ref(true)
const processing = ref(false)
const defaultData = ref({
  configType: 'asset_configuration',
})
const formRef = ref(null)

const defaultUsbConfiguration = computed({
  get() {
    return defaultData.value
  },
  set(value) {
    defaultData.value = value
  },
})

const cloningId = window.history.state?.cloningId

const getCloningItemData = () => {
  return getApi(cloningId, moduleName).then(
    (data) => {
      defaultData.value = {
        ...data,
        id: undefined,
        endPointIds: [],
        displayName: `${t('copy_of_name', { name: data.displayName })}`,
      }
    },
    () => router.replace({ name: '404' })
  )
}

let p = Promise.resolve()
if (cloningId) {
  p = getCloningItemData()
}
p.then(() => {
  loading.value = false
})

const submitForm = () => {
  formRef.value.submit()
}

const handleFormSubmitted = (data) => {
  processing.value = true
  const obj = {}
  return createApi(
    {
      ...data,
      configuration: (obj.configuration = (data.usbConfigItems || []).map((item) => ({
        configId: item.id,
      }))),
      displayName: data.displayName,
      assetConfiguration: 'usb_configuration',
      remoteDeployStage: 'ready_to_deploy',
      configType: data.configType,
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
