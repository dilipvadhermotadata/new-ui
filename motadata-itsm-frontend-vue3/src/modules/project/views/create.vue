<template>
  <FlotoFixedView>
    <div class="flex flex-col h-full">
      <!-- Fixed Header Section -->
      <div class="flex-shrink-0">
        <MRow :gutter="0">
          <MCol :size="8">
            <FlotoPageHeader :back-link="backRoute" use-divider :title="`${t('create_project')}`">
              <template #after-title>
                <div class="inline-flex justify-end">
                  <MButton id="create-btn" :loading="processing" type="submit" @click="submitForm">
                    {{ t('create') }}
                  </MButton>
                  <FlotoLink id="cancel-btn" :to="backRoute" variant="default" as-button>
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
              <MCol :size="8">
                <ProjectForm
                  ref="formRef"
                  :key="formConsumerKey"
                  :module-name="moduleName"
                  :value="defaultProject"
                  with-submit
                  :avoid-default-value="isCloning"
                  :use-end-date="!isCloning"
                  :is-cloning="isCloning"
                  @submit="handleFormSubmitted"
                />
              </MCol>
            </MRow>
          </div>
        </FlotoScrollView>
      </div>
    </div>
  </FlotoFixedView>
</template>

<script setup>
/**
 * Project Create View
 * Handles creation of new projects and cloning existing projects
 */
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import { useModulesStore } from '@/state/modulesStore'
import { useAuthComputed } from '@/state/auth/helpers'
import { generateId } from '@utils/id'
import ProjectForm from '../components/project-form.vue'
import { createApi, cloneProjectApi, getApi } from '../project-api'

defineOptions({
  name: 'ProjectCreateView',
})

// Composables
const router = useRouter()
const { t, tc } = useI18n()
const modulesStore = useModulesStore()
const { isPortalLogin } = useAuthComputed()

// Reactive state
const processing = ref(false)
const formRef = ref(null)
const formConsumerKey = ref(generateId())
const defaultProject = ref({})

// Computed properties
const moduleName = computed(() => 'project')

const backRoute = computed(() =>
  isPortalLogin.value
    ? modulesStore.getModuleRoute('support-portal', 'project')
    : modulesStore.getModuleRoute('project', '')
)

// Get cloningId from history state (not exposed in URL)
const cloningId = computed(() => history.state?.cloningId || null)
const isCloning = computed(() => Boolean(cloningId.value))

// Methods
const loadCloningData = async () => {
  if (!cloningId.value) return

  try {
    const data = await getApi(cloningId.value)
    defaultProject.value = {
      ...data,
      fileAttachments: [],
      id: undefined,
      displayName: `${t('copy_of_name', { name: data.displayName })}`,
    }
    formConsumerKey.value = generateId()
  } catch (error) {
    console.error('Failed to load cloning data:', error)
  }
}

const submitForm = () => {
  formRef.value?.submit()
}

const handleFormSubmitted = async (projectData) => {
  if (processing.value) return

  try {
    processing.value = true

    // Clone or create project based on context
    const result = isCloning.value
      ? await cloneProjectApi(projectData, cloningId.value)
      : await createApi(projectData)

    // Navigate to project detail view
    const viewRoute = isPortalLogin.value
      ? modulesStore.getModuleRoute('support-portal', 'view-project', {
          params: { id: result.id },
        })
      : modulesStore.getModuleRoute('project', 'view', {
          params: { id: result.id },
        })

    router.push(viewRoute)
  } catch (error) {
    console.error('Project creation failed:', error)
    processing.value = false
  }
}

// Lifecycle hooks
onMounted(() => {
  if (cloningId.value) {
    loadCloningData()
  }
})
</script>
