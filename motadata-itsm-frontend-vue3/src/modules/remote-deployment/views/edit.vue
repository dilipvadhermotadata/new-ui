<template>
  <FlotoFixedView>
    <div class="flex flex-col h-full">
      <MRow v-if="defaultRemoteDeployment" :gutter="0">
        <MCol :size="10">
          <FlotoPageHeader
            use-divider
            :back-link="
              modulesStore.getModuleRoute('remote-deployment', 'view', {
                params: { id: defaultRemoteDeployment.id },
              })
            "
            :title="`${t('edit_deployment')}`"
          >
            <template #after-title>
              <div class="inline-flex justify-end">
                <MButton
                  id="publish-btn"
                  variant="primary"
                  :loading="publish && processing"
                  type="submit"
                  @click="submitPublishForm"
                >
                  {{ tc('publish') }}
                </MButton>
                <MButton
                  id="saveas-draft-btn"
                  :loading="!publish && processing"
                  type="submit"
                  @click="submitForm"
                >
                  {{ t('save_as_draft') }}
                </MButton>
                <FlotoLink
                  id="cancel-btn"
                  :to="
                    modulesStore.getModuleRoute('remote-deployment', 'view', {
                      params: { id: defaultRemoteDeployment.id },
                    })
                  "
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
      <FlotoScrollView class="flex-1 h-full min-h-0">
        <div class="flex flex-col h-full">
          <MRow :gutter="0" class="px-2 flex-1">
            <MCol :size="10">
              <FlotoContentLoader :loading="loading" skeleton="form">
                <RemoteDeploymentForm
                  ref="formRef"
                  :default-value="defaultRemoteDeployment"
                  :module-name="moduleName"
                  @submit="handleFormSubmitted"
                />
              </FlotoContentLoader>
            </MCol>
          </MRow>
        </div>
      </FlotoScrollView>
    </div>
  </FlotoFixedView>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import { useAuthComputed } from '@/state/auth/helpers'
import { useModulesStore } from '@/state/modulesStore'
import RemoteDeploymentForm from '../components/form-components/remote-deployment-form.vue'
import { getApi, updateApi } from '../remote-deployment-api'

// Component name
defineOptions({
  name: 'EditRemoteDeployment',
})

// Composables
const route = useRoute()
const router = useRouter()
const { t, tc } = useI18n()
const authComputed = useAuthComputed()
const modulesStore = useModulesStore()

// Template refs
const formRef = ref(null)

// Reactive data
const processing = ref(false)
const loading = ref(true)
const publish = ref(false)
const defaultRemoteDeployment = ref({})

// Get module name from route params
const moduleName = route.params.configType

// Methods
const submitForm = () => {
  publish.value = false
  formRef.value?.submit()
}

const submitPublishForm = () => {
  publish.value = true
  formRef.value?.submit()
}

const handleFormSubmitted = (remoteDeployment) => {
  processing.value = true
  return updateApi(
    {
      ...remoteDeployment,
      remoteDeployStage: publish.value ? 'ready_to_deploy' : 'draft',
    },
    route.params.configType
  )
    .then((data) => {
      router.push(
        modulesStore.getModuleRoute('remote-deployment', 'view', {
          params: {
            id: data.id,
          },
        })
      )
    })
    .finally(() => {
      processing.value = false
    })
}

// Lifecycle hooks
onMounted(() => {
  getApi(route.params.id, route.params.configType)
    .then((data) => {
      defaultRemoteDeployment.value = data
      loading.value = false
    })
    .catch(() => {
      router.replace({ name: '404' })
    })
})
</script>
