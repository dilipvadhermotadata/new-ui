<template>
  <FlotoFixedView>
    <div class="flex flex-col h-full">
      <div class="flex-shrink-0">
        <MRow :gutter="0" class="px-4">
          <MCol :size="8">
            <FlotoPageHeader
              use-divider
              :use-padding="false"
              :back-link="getModuleRoute('asset-management', 'manage-baseline')"
              :title="t('create_baseline')"
            >
              <template #after-title>
                <div class="inline-flex justify-end">
                  <MButton id="create-btn" :loading="processing" type="submit" @click="submitForm">
                    {{ t('create') }}
                  </MButton>
                  <FlotoLink
                    id="cancel-btn"
                    :to="getModuleRoute('asset-management', 'manage-baseline')"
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
        <FlotoScrollView v-floto-popup-scroll class="h-full">
          <MRow :gutter="0" class="px-4">
            <MCol :size="8">
              <BaselineForm
                ref="formRef"
                :default-value="defaultBaseline"
                @submit="handleFormSubmitted"
              />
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
import BaselineForm from '../../components/manage-baseline/baseline-form.vue'
import { createManageBaselineApi } from '../../api/manage-baseline-api'

defineOptions({ name: 'ManageBaselineCreate' })

const { t } = useI18n()
const { getModuleRoute } = useModules()
const router = useRouter()

const formRef = ref(null)
const processing = ref(false)

const defaultBaseline = {
  qualifications: { groups: [], operators: [] },
}

const submitForm = () => {
  formRef.value.submit()
}

const handleFormSubmitted = (baseline) => {
  processing.value = true
  return createManageBaselineApi(baseline)
    .then(() => {
      router.push(getModuleRoute('asset-management', 'manage-baseline'))
    })
    .finally(() => (processing.value = false))
}
</script>
