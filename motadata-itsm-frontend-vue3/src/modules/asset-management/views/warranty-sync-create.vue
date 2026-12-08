<template>
  <FlotoFixedView>
    <div class="flex flex-col h-full">
      <div class="flex-shrink-0">
        <MRow :gutter="0" class="px-4">
          <MCol :size="8">
            <FlotoPageHeader use-divider :back-link="backRoute" :title="t('create_warranty_sync')">
              <template #after-title>
                <div class="inline-flex justify-end">
                  <MButton id="create-btn" :loading="processing" type="submit" @click="submitForm">
                    {{ t('create') }}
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
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import { useModulesStore } from '@/state/modulesStore'
import WarrantySyncForm from '../components/warranty-sync-form.vue'
import {
  createWarrantySyncApi,
  getWarrantySyncApi,
  getSupportDataApi,
} from '../api/warranty-sync-api'

defineOptions({
  name: 'WarrantySyncCreate',
})

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const modulesStore = useModulesStore()

const formRef = ref(null)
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

const getCloningItemData = () => {
  return getWarrantySyncApi(history.state.cloningId).then((data) => {
    defaultWarrantySync.value = {
      ...data,
      id: undefined,
      name: `${t('copy_of')} ${data.name}`,
      clientSecret: '',
    }
  })
}

const onApplicableModuleChange = (selectedModule) => {
  getSupportData(selectedModule)
}

const getSupportData = (selectedModule) => {
  getSupportDataApi(selectedModule).then((data) => {
    supportData.value = Object.freeze(data)
  })
}

const submitForm = () => {
  formRef.value?.submit()
}

const handleSave = (data) => {
  processing.value = true
  return createWarrantySyncApi(data)
    .then(() => {
      router.push(backRoute.value)
    })
    .finally(() => (processing.value = false))
}

onMounted(() => {
  if (history.state.cloningId) {
    getCloningItemData()
  }
})
</script>
