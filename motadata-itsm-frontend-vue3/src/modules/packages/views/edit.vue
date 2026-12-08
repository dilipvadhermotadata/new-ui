<template>
  <FlotoFixedView>
    <div class="flex flex-col h-full">
      <div class="flex-shrink-0">
        <MRow :gutter="0" class="px-4">
          <MCol :size="10">
            <FlotoPageHeader
              use-divider
              :back-link="!disabled ? modulesStore.getModuleRoute('packages') : ''"
              :title="!disabled ? t('edit_package') : t('package_details')"
            >
              <template v-if="!disabled" v-slot:after-title>
                <div class="inline-flex justify-end">
                  <MButton :loading="processing" type="submit" class="mx-1" @click="submitForm">
                    {{ tc('update') }}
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
                  :disabled="disabled"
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
import { ref, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import { useModulesStore } from '@/state/modulesStore'
import { getPackagesApi, updatePackagesApi } from '../packages-api'
import PackagesForm from '../components/form-components/packages-form.vue'

defineOptions({ name: 'EditPackages' })

const props = defineProps({
  disabled: { type: Boolean, default: false },
})

const { t, tc } = useI18n()
const route = useRoute()
const router = useRouter()
const modulesStore = useModulesStore()

const formRef = ref(null)
const processing = ref(false)
const loading = ref(true)
const defaultData = ref({
  installationAction: {},
  unInstallationAction: {},
})

const disabled = computed(() => props.disabled || !!route.query.disabled)

getPackagesApi(route.params.id).then(
  (data) => {
    loading.value = false
    defaultData.value = data
  },
  () => router.replace({ name: '404' })
)

function submitForm() {
  formRef.value.submit()
}

function handleFormSubmitted(packages) {
  processing.value = true
  return updatePackagesApi({
    ...packages,
  })
    .then((data) => {
      router.push(modulesStore.getModuleRoute('packages'))
    })
    .finally(() => (processing.value = false))
}
</script>
