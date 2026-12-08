<template>
  <FlotoContentLoader :loading="loading" class="flex flex-col">
    <FlotoFixedView>
      <div class="flex flex-col h-full">
        <div class="flex-shrink-0">
          <MRow :gutter="0" class="px-4">
            <MCol :size="8">
              <FlotoPageHeader
                use-divider
                :use-padding="false"
                :back-link="getModuleRoute('asset-management', 'manage-baseline')"
                :title="t('edit_baseline')"
              >
                <template #after-title>
                  <div class="inline-flex justify-end">
                    <MButton
                      id="update-btn"
                      :loading="processing"
                      type="submit"
                      @click="submitForm"
                    >
                      {{ t('update') }}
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
                  v-if="defaultBaseline.id"
                  ref="formRef"
                  :default-value="defaultBaseline"
                  :processing="false"
                  @submit="handleFormSubmitted"
                />
              </MCol>
            </MRow>
          </FlotoScrollView>
        </div>
      </div>
    </FlotoFixedView>
  </FlotoContentLoader>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import { useModules } from '@/composables/useModules'
import BaselineForm from '../../components/manage-baseline/baseline-form.vue'
import { getBaselineApi, updateManageBaselineApi } from '../../api/manage-baseline-api'

defineOptions({ name: 'ManageBaselineEdit' })

const { t } = useI18n()
const { getModuleRoute } = useModules()
const route = useRoute()
const router = useRouter()

const formRef = ref(null)
const loading = ref(true)
const processing = ref(false)
const defaultBaseline = ref({})

onMounted(() => {
  getBaselineApi(route.params.id).then(
    (data) => {
      loading.value = false
      defaultBaseline.value = data
    },
    () => router.replace({ name: '404' })
  )
})

const submitForm = () => {
  formRef.value.submit()
}

const handleFormSubmitted = (baseline) => {
  processing.value = true
  updateManageBaselineApi(baseline)
    .then(() => {
      router.push(getModuleRoute('asset-management', 'manage-baseline'))
    })
    .finally(() => (processing.value = false))
}
</script>
