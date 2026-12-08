<template>
  <FlotoContentLoader :loading="loading" class="flex flex-col">
    <FlotoFixedView>
      <div class="flex flex-col h-full">
        <div class="flex-shrink-0">
          <MRow :gutter="0" class="px-4">
            <MCol :size="8">
              <FlotoPageHeader use-divider :back-link="backRoute" :title="t('edit_warranty_sync')">
                <template #after-title>
                  <div class="inline-flex justify-end">
                    <MButton
                      id="update-btn"
                      :loading="processing"
                      type="submit"
                      @click="updateForm"
                    >
                      {{ t('update') }}
                    </MButton>
                    <FlotoLink id="cancel-btn" :to="backRoute" as-button variant="default">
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
                <WarrantySyncForm
                  v-if="defaultWarrantySync.id"
                  ref="formRef"
                  :default-value="defaultWarrantySync"
                  :support-data="supportData"
                  :back-route="backRoute"
                  :processing="processing"
                  @submit="handleSave"
                  @applicable-module-change="onApplicableModuleChange"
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
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import { useModulesStore } from '@/state/modulesStore'
import WarrantySyncForm from '../components/warranty-sync-form.vue'
import {
  updateWarrantySyncApi,
  getWarrantySyncApi,
  getSupportDataApi,
} from '../api/warranty-sync-api'

defineOptions({
  name: 'WarrantySyncEdit',
})

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const modulesStore = useModulesStore()

const formRef = ref(null)
const loading = ref(true)
const processing = ref(false)
const supportData = ref({})
const defaultWarrantySync = ref({
  qualifications: {
    groups: [],
    operators: [],
  },
})

const backRoute = computed(() => {
  return modulesStore.getModuleRoute('asset-management', 'warranty-sync')
})

const getWarrantySync = (id) => {
  return getWarrantySyncApi(id).then(
    (response) => {
      defaultWarrantySync.value = {
        ...response,
        clientSecret: '',
      }
      return getSupportData(defaultWarrantySync.value.syncFor)
    },
    () => router.replace({ name: '404' })
  )
}

const onApplicableModuleChange = (selectedModule) => {
  getSupportData(selectedModule)
}

const getSupportData = (selectedModule) => {
  getSupportDataApi(selectedModule).then((data) => {
    supportData.value = Object.freeze(data)
    loading.value = false
  })
}

const updateForm = () => {
  formRef.value?.submit()
}

const handleSave = (data) => {
  processing.value = true
  return updateWarrantySyncApi(data)
    .then(() => {
      router.push(backRoute.value)
    })
    .finally(() => (processing.value = false))
}

onMounted(() => {
  getWarrantySync(route.params.id)
})
</script>
