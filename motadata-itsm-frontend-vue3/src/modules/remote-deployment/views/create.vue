<template>
  <FlotoFixedView>
    <div class="flex flex-col h-full">
      <div class="flex-shrink-0">
        <MRow :gutter="0">
          <MCol :size="10">
            <FlotoPageHeader
              use-divider
              :back-link="
                getModuleRoute('remote-deployment', undefined, {
                  params: { configType: moduleName },
                })
              "
              :title="`${t('create_type_deployment', {
                type: tc(
                  moduleName === constants.REGISTRY_REMOTE_DEPLOYMENT
                    ? constants.REGISTRY
                    : remoteDeploymentModuleMap()[moduleName]
                ),
              })}`"
            >
              <template v-slot:after-title>
                <div class="inline-flex justify-end">
                  <MButton
                    id="publish-btn"
                    variant="primary"
                    :loading="publish && processing"
                    type="submit"
                    class="mx-1"
                    @click="submitPublishForm"
                  >
                    {{ tc('publish') }}
                  </MButton>
                  <MButton
                    v-if="canSaveAsDraft"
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
                      getModuleRoute('remote-deployment', undefined, {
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
      </div>

      <!-- Scrollable Content Section -->
      <div class="flex-1 min-h-0">
        <FlotoScrollView class="h-full">
          <div class="flex flex-col h-full">
            <MRow :gutter="0" class="px-2 flex-1">
              <MCol :size="10">
                <FlotoContentLoader :loading="loading" skeleton="form">
                  <RemoteDeploymentForm
                    ref="formRef"
                    :module-name="moduleName"
                    :default-value="defaultRemoteDeployment"
                    @submit="handleFormSubmitted"
                  />
                </FlotoContentLoader>
              </MCol>
            </MRow>
          </div>
        </FlotoScrollView>
      </div>
    </div>
  </FlotoFixedView>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import { searchPatchBasedOnComputerApi } from '@modules/patch/patch-api'
import { searchComputerBasedOnPatchApi } from '@modules/computer/computer-api'
import RemoteDeploymentForm from '../components/form-components/remote-deployment-form.vue'
import { createApi } from '../remote-deployment-api'
import { remoteDeploymentModuleMap } from '../helpers/options-map'
import constants from '@/constants'
import { useModulesStore } from '@/state/modulesStore'

defineOptions({ name: 'CreateRemoteDeployment', inheritAttrs: false })

const capturedState = { ...history.state }

const route = useRoute()
const router = useRouter()
const { t, tc } = useI18n()
const { getModuleRoute, getRoute } = useModulesStore()

const moduleName = computed(() => route.params.configType)

const processing = ref(false)
const loading = ref(true)
const publish = ref(false)
const canSaveAsDraft = ref(true)

const defaultData = ref({
  action: 'install',
  configType:
    moduleName.value === constants.REGISTRY_REMOTE_DEPLOYMENT
      ? constants.REGISTRY
      : remoteDeploymentModuleMap()[moduleName.value],
})

const defaultRemoteDeployment = computed({
  get() {
    return defaultData.value
  },
  set(value) {
    defaultData.value = value
  },
})

const formRef = ref(null)

const getDefaultData = () => {
  const promiseList = []

  const patchId = capturedState?.patchId
  const patchIds = capturedState?.patchIds
  const endPointId = capturedState?.endPointId
  const endPointIds = capturedState?.endPointIds
  const action = capturedState?.action

  if (patchId) {
    promiseList.push(
      searchComputerBasedOnPatchApi(+patchId, 'missing', {}).then(({ items }) => {
        return {
          ...defaultRemoteDeployment.value,
          patchIds: [+patchId],
          endPointIds: items.map((i) => i.id),
          ...((action || []).length ? { action: action } : {}),
        }
      })
    )
    canSaveAsDraft.value = false
  }
  if (patchIds || endPointIds) {
    promiseList.push(
      Promise.resolve({
        ...defaultRemoteDeployment.value,
        ...((patchIds || []).length ? { patchIds: patchIds } : {}),
        ...((endPointIds || []).length ? { endPointIds: endPointIds } : {}),
        ...((action || []).length ? { action: action } : {}),
      })
    )
    canSaveAsDraft.value = false
  }
  if (endPointId) {
    promiseList.push(
      searchPatchBasedOnComputerApi(+endPointId, 'missing', {}).then(({ items }) => {
        return {
          ...defaultRemoteDeployment.value,
          endPointIds: [+endPointId],
          patchIds: items.map((i) => i.id),
          ...((action || []).length ? { action: action } : {}),
        }
      })
    )
    canSaveAsDraft.value = false
  }
  Promise.all(promiseList)
    .then(([data]) => {
      if (data) {
        defaultRemoteDeployment.value = {
          ...defaultRemoteDeployment.value,
          ...data,
        }
      }
      loading.value = false
    })
    .catch(() => {
      loading.value = false
    })
}

const submitForm = () => {
  publish.value = false
  formRef.value?.submit()
}

const submitPublishForm = () => {
  publish.value = true
  formRef.value?.submit()
}

const handleFormSubmitted = (purchase) => {
  processing.value = true
  return createApi(
    {
      ...purchase,
      remoteDeployStage: publish.value ? 'ready_to_deploy' : 'draft',
    },
    moduleName.value
  )
    .then((data) => {
      router.push(
        getModuleRoute('remote-deployment', 'view', {
          params: {
            id: data.id,
          },
        })
      )
    })
    .finally(() => (processing.value = false))
}

onMounted(() => {
  getDefaultData()
})
</script>
