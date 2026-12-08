<template>
  <FlotoFixedView>
    <div class="flex flex-col h-full">
      <div class="flex-shrink-0">
        <MRow :gutter="0" class="px-4">
          <MCol :size="10">
            <FlotoPageHeader
              use-divider
              :use-padding="false"
              :back-link="!isDisabled ? getModuleRoute('registry-template') : ''"
              :title="!isDisabled ? t('edit_registry_template') : t('registry_template_detail')"
            >
              <template v-if="!isDisabled" v-slot:after-title>
                <div class="inline-flex justify-end">
                  <MButton
                    class="!mx-2"
                    :disabled="defaultData && defaultData.id && defaultData.canEdit === false"
                    :loading="processing"
                    type="submit"
                    @click="submitForm"
                  >
                    {{ tc('update') }}
                  </MButton>
                  <FlotoLink
                    :to="getModuleRoute('registry-template')"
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
                <RegistryTemplateForm
                  ref="formRef"
                  :disabled="isDisabled"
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
import { useRouter, useRoute } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import { useModules } from '@/composables/useModules'
import { getRegistryTemplateApi, updateRegistryTemplateApi } from '../registry-template-api'
import RegistryTemplateForm from '../components/form-components/registry-template-form.vue'

defineOptions({ name: 'EditRegistryTemplate' })

const props = defineProps({
  disabled: { type: Boolean, default: false },
})

const { t, tc } = useI18n()
const { getModuleRoute } = useModules()
const router = useRouter()
const route = useRoute()

const isDisabled = ref(route.query.disabled || props.disabled)
const processing = ref(false)
const defaultData = ref({ registryItems: [] })
const loading = ref(true)
const formRef = ref(null)

getRegistryTemplateApi(route.params.id).then(
  (data) => {
    loading.value = false
    defaultData.value = data
  },
  () => router.replace({ name: '404' })
)

function submitForm() {
  formRef.value.submit()
}

function handleFormSubmitted(registryTemplate) {
  processing.value = true
  return updateRegistryTemplateApi({
    ...registryTemplate,
  })
    .then(() => {
      router.push(getModuleRoute('registry-template'))
    })
    .finally(() => (processing.value = false))
}
</script>
