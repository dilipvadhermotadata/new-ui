<template>
  <FlotoFixedView>
    <MRow class="h-100">
      <MCol :size="12" class="flex flex-col h-100">
        <MRow :gutter="0">
          <MCol :size="10">
            <FlotoPageHeader
              use-divider
              :back-link="
                modulesStore.getModuleRoute('patch', undefined, {
                  params: { configType: moduleName },
                })
              "
              :title="`${t('create_manual_patch')}`"
            >
              <template v-slot:after-title>
                <div class="inline-flex justify-end">
                  <MButton id="create-btn" :loading="processing" type="submit" @click="submitForm">
                    {{ tc('create') }}
                  </MButton>
                  <FlotoLink
                    id="cancel-btn"
                    :to="
                      modulesStore.getModuleRoute('patch', undefined, {
                        params: { configType: moduleName },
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
        <FlotoScrollView>
          <MRow :gutter="0" class="px-2">
            <MCol :size="10">
              <FlotoContentLoader :loading="loading" skeleton="form">
                <ManualPatchForm
                  ref="formRef"
                  :module-name="moduleName"
                  :default-value="defaultPatchData"
                  @submit="handleFormSubmitted"
                />
              </FlotoContentLoader>
            </MCol>
          </MRow>
        </FlotoScrollView>
      </MCol>
    </MRow>
  </FlotoFixedView>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
import { useModulesStore } from '@state/modulesStore'
import ManualPatchForm from '../components/manual-patch-form.vue'
import { manualpatchcreateApi } from '../patch-api'

defineOptions({ name: 'ManualPatchCreate' })

const route = useRoute()
const router = useRouter()
const { t, tc } = useI18n()
const modulesStore = useModulesStore()

const moduleName = computed(() => route.params.configType || Constants.PATCH)

const formRef = ref(null)
const processing = ref(false)
const loading = ref(true)

const defaultPatchData = ref({
  platform: 'windows',
})

onMounted(() => {
  getDefaultData()
})

function getDefaultData() {
  loading.value = false
}

function submitForm() {
  formRef.value?.submit()
}

function handleFormSubmitted(patch) {
  processing.value = true
  return manualpatchcreateApi(patch)
    .then((data) => {
      router.push({ name: 'patch.view', params: { id: data.id } })
    })
    .finally(() => (processing.value = false))
}
</script>
