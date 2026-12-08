<template>
  <FlotoFixedView>
    <div class="flex flex-col h-full">
      <div class="flex-shrink-0">
        <MRow :gutter="0" class="px-4">
          <MCol :size="10">
            <FlotoPageHeader
              use-divider
              :use-padding="false"
              :back-link="modulesStore.getModuleRoute('packages')"
              :title="tc('add_package')"
            >
              <template v-slot:after-title>
                <div class="inline-flex justify-end">
                  <MButton class="!mx-2" :loading="processing" type="submit" @click="submitForm">
                    {{ tc('add') }}
                  </MButton>
                  <FlotoLink
                    :to="modulesStore.getModuleRoute('packages')"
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
      <div class="flex-1 min-h-0">
        <FlotoScrollView class="h-full">
          <MRow :gutter="0" class="px-4">
            <MCol :size="10">
              <FlotoContentLoader :loading="loading" skeleton="form">
                <PackagesForm
                  ref="formRef"
                  :default-value="defaultData"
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
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import { useModulesStore } from '@/state/modulesStore'
import { createPackagesApi } from '../packages-api'
import PackagesForm from '../components/form-components/packages-form.vue'

defineOptions({ name: 'CreatePackages' })

const { t, tc } = useI18n()
const router = useRouter()
const modulesStore = useModulesStore()

const formRef = ref(null)
const processing = ref(false)
const loading = ref(false)
const defaultData = ref({
  fileType: 'msi',
  fileLocation: 'shared_directory',
  osPlatform: 'windows',
  installationAction: {
    preInstallationAction: [],
    postInstallationAction: [],
  },
  unInstallationAction: {},
})

function submitForm() {
  formRef.value.submit()
}

function handleFormSubmitted(packages) {
  processing.value = true
  return createPackagesApi({
    ...packages,
  })
    .then((data) => {
      router.push(modulesStore.getModuleRoute('packages'))
    })
    .finally(() => (processing.value = false))
}
</script>
