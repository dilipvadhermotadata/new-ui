<template>
  <MRow class="h-full">
    <MCol :size="12" class="flex flex-col h-full">
      <MRow :gutter="0">
        <MCol :size="8">
          <FlotoPageHeader
            use-divider
            :back-link="getModuleRoute('contract')"
            :title="`${t('create_contract')}`"
          >
            <template #after-title>
              <div class="inline-flex justify-end">
                <MButton id="create-btn" :loading="processing" type="submit" @click="submitForm">
                  {{ t('create') }}
                </MButton>
                <FlotoLink
                  id="cancel-btn"
                  :to="getModuleRoute('contract')"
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
      <FlotoScrollView>
        <MRow :gutter="0" class="px-2">
          <MCol :size="8">
            <ContractForm ref="formRef" :value="defaultContract" @submit="handleFormSubmitted" />
          </MCol>
        </MRow>
      </FlotoScrollView>
    </MCol>
  </MRow>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import ContractForm from '../components/contract-form.vue'
import { createApi } from '../contracts-api'
import { useModulesStore } from '@/state/modulesStore'
import { useI18n } from '@/composables/useI18n'

const router = useRouter()
const { getModuleRoute } = useModulesStore()
const { t, tc } = useI18n()

const processing = ref(false)
const formRef = ref()

const defaultContract = computed(() => ({}))

function submitForm() {
  if (formRef.value && typeof formRef.value.submit === 'function') {
    formRef.value.submit()
  }
}

function handleFormSubmitted(contract) {
  processing.value = true
  return createApi(contract)
    .then((data) => {
      router.push(
        getModuleRoute('contract', 'view', {
          params: { id: data.id },
        })
      )
    })
    .finally(() => {
      processing.value = false
    })
}
</script>
