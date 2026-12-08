<template>
  <FlotoFixedView>
    <div class="flex flex-col h-full">
      <div class="flex-shrink-0">
        <MRow :gutter="0" class="px-4">
          <MCol :size="10">
            <FlotoPageHeader
              use-divider
              :use-padding="false"
              :back-link="getModuleRoute('registry-template')"
              :title="tc('add_registry_template')"
            >
              <template v-slot:after-title>
                <div class="inline-flex justify-end">
                  <MButton class="!mx-2" :loading="processing" type="submit" @click="submitForm">
                    {{ tc('add') }}
                  </MButton>
                  <FlotoLink :to="getModuleRoute('registry-template')" as-button variant="default">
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
import { useModules } from '@/composables/useModules'
import { createRegistryTemplateApi } from '../registry-template-api'
import RegistryTemplateForm from '../components/form-components/registry-template-form.vue'

defineOptions({ name: 'CreateRegistryTemplate' })

const { t, tc } = useI18n()
const { getModuleRoute } = useModules()
const router = useRouter()

const processing = ref(false)
const defaultData = ref({ registryItems: [] })
const loading = ref(false)
const formRef = ref(null)

function submitForm() {
  formRef.value.submit()
}

function handleFormSubmitted(registryTemplate) {
  processing.value = true
  return createRegistryTemplateApi({
    ...registryTemplate,
  })
    .then(() => {
      router.push(getModuleRoute('registry-template'))
    })
    .finally(() => (processing.value = false))
}
</script>
