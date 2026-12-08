<template>
  <FlotoContentLoader class="h-full" :loading="loading" skeleton="detail-v2">
    <DetailV2
      v-if="!loading && resource.id"
      :resource="resource"
      :image="image"
      :module-name="moduleName"
      :allowed-tabs="allowedTabs"
      :active-tab-key="activeTabKey"
      :tab-component="tabComponent"
      :tab-component-props="tabComponentProps"
      @update:active-tab-key="activeTabKey = $event"
    >
      <template #before-title>
        <FlotoBackButton :to="backRoute" class="text-neutral-light mr-2 mt-1" />
      </template>
      <template #actions>
        <MTooltip placement="bottom">
          <template #trigger>
            <MButton
              id="refresh-btn"
              shape="circle"
              variant="neutral-lighter"
              :shadow="false"
              :aria-label="t('refresh')"
              @click="refreshResource"
            >
              <MIcon name="sync" size="md" />
            </MButton>
          </template>
          {{ t('refresh') }}
        </MTooltip>
        <MTooltip placement="bottom">
          <template #trigger>
            <MButton
              id="edit-btn"
              shape="circle"
              variant="neutral-lighter"
              :shadow="false"
              :aria-label="t('edit')"
              @click="handleEdit"
            >
              <MIcon name="lucide-square-pen" size="md" />
            </MButton>
          </template>
          {{ t('edit') }}
        </MTooltip>
        <FlotoDeleteBtn
          :message="t('confirm_delete_item', { item: t('deployment') })"
          @confirm="handleDelete"
        >
          <!-- FlotoDeleteBtn binds its popconfirm to one element; MTooltip adds its own wrapper. -->
          <template #trigger>
            <span>
              <MTooltip placement="bottom">
                <template #trigger>
                  <MButton
                    id="delete-btn"
                    shape="circle"
                    variant="neutral-lighter"
                    :shadow="false"
                    :aria-label="t('delete')"
                  >
                    <MIcon name="lucide-trash-2" size="md" class="text-secondary-red" />
                  </MButton>
                </template>
                {{ t('delete') }}
              </MTooltip>
            </span>
          </template>
        </FlotoDeleteBtn>
      </template>
    </DetailV2>

    <FlotoDrawerForm
      width="30%"
      :open="isEditing"
      @cancel="isEditing = false"
      @submit="handleUpdateDeployment"
    >
      <template #header>{{ t('edit_module', { module: t('deployment') }) }}</template>
      <MRow :gutter="16">
        <MCol :size="12">
          <FlotoFormItem
            v-model="editForm.startTime"
            :label="t('start_date')"
            rules="required|nonzero"
          >
            <FlotoDatePicker
              v-model="editForm.startTime"
              :show-time="true"
              :disabled="isStartDateDisabled"
              :min-date="Date.now()"
              :disabled-time="disabledStartTime"
            />
          </FlotoFormItem>
        </MCol>
        <MCol :size="12">
          <FlotoFormItem
            v-model="editForm.expiryTime"
            :label="t('expires_on')"
            :rules="{ min_date: minEndDate }"
          >
            <FlotoDatePicker
              v-model="editForm.expiryTime"
              :show-time="true"
              :min-date="minEndDate"
            />
          </FlotoFormItem>
        </MCol>
      </MRow>
      <template #actions="{ submit, hide }">
        <MButton :loading="updating" @click="submit">
          {{ t('update') }}
        </MButton>
        <MButton variant="default" class="ml-2" @click="hide">
          {{ t('cancel') }}
        </MButton>
      </template>
    </FlotoDrawerForm>
  </FlotoContentLoader>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import { useModules } from '@/composables/useModules'
import moment from 'moment'
import Constants from '@/constants'
import {
  getDeploymentTaskApi,
  getImageApi,
  updateDeploymentTaskApi,
  deleteDeploymentTaskApi,
} from '../os-deployment-api'
import AuditContainer from '@/components/audit/audit-container.vue'
import DetailV2 from './detail/detail-v2.vue'
import InstallationStatusTab from './installation-status-tab.vue'

defineOptions({ name: 'DeploymentDetail' })

const { t } = useI18n()
const router = useRouter()
const { getModuleRoute } = useModules()

const props = defineProps({
  resourceId: { type: [String, Number], required: true },
  moduleName: { type: String, default: Constants.OS_DEPLOYMENT },
})

const loading = ref(true)
const activeTabKey = ref('installation-status')

const backRoute = computed(() => getModuleRoute('os-deployment', 'deployment-list'))

const resource = ref({})
const image = ref({})
const isEditing = ref(false)
const updating = ref(false)
const editForm = reactive({
  startTime: '',
  expiryTime: '',
})

const allowedTabs = computed(() => [
  { id: 'installation-status', name: t('installation_status'), component: InstallationStatusTab },
  {
    id: 'audit-trail',
    name: t('audit_trail'),
    component: AuditContainer,
    componentProps: { moduleName: props.moduleName },
  },
])

const activeTab = computed(
  () => allowedTabs.value.find((tab) => tab.id === activeTabKey.value) || {}
)
const tabComponent = computed(() => activeTab.value.component)
const tabComponentProps = computed(() => activeTab.value.componentProps || {})

// Edit rules per user story:
// i. Deployment already started → start date NOT editable, can only extend end-date
// ii. Deployment expired → can set both start date and end-date
// iii. Deployment scheduled (future) → can set both start date and end-date
const isDeploymentStarted = computed(() => {
  const startTime = resource.value.startTime || 0
  const expiryTime = resource.value.expiryTime || 0
  const now = Date.now()
  return startTime > 0 && startTime <= now && (expiryTime === 0 || expiryTime > now)
})

const isStartDateDisabled = computed(() => isDeploymentStarted.value)

const minEndDate = computed(() => {
  if (isDeploymentStarted.value) {
    const currentExpiry = resource.value.expiryTime || 0
    return currentExpiry > Date.now() ? currentExpiry : moment(Date.now()).add(1, 'hour').valueOf()
  }
  const base = editForm.startTime || Date.now()
  return moment(base).add(1, 'hour').valueOf()
})

const disabledStartTime = computed(() => {
  return (date) => {
    const now = new Date()
    return date < now
  }
})

// The legacy primary row refetched its image on every (re)mount, i.e. after each load.
function loadImage(imageId) {
  if (!imageId) {
    image.value = {}
    return
  }
  getImageApi(imageId)
    .then((data) => {
      image.value = data
    })
    .catch(() => {
      image.value = {}
    })
}

function refreshResource() {
  loading.value = true
  getDeploymentTaskApi(props.resourceId)
    .then((data) => {
      resource.value = data
      loadImage(data.imageId)
    })
    .catch(() => {})
    .finally(() => {
      loading.value = false
    })
}

function handleEdit() {
  editForm.startTime = resource.value.startTime || ''
  editForm.expiryTime = resource.value.expiryTime || ''
  isEditing.value = true
}

function handleUpdateDeployment() {
  updating.value = true
  updateDeploymentTaskApi({
    id: props.resourceId,
    startTime: editForm.startTime ? Number(editForm.startTime) : undefined,
    expiryTime: editForm.expiryTime ? Number(editForm.expiryTime) : 0,
  })
    .then(() => {
      isEditing.value = false
      refreshResource()
    })
    .catch(() => {})
    .finally(() => {
      updating.value = false
    })
}

function handleDelete() {
  deleteDeploymentTaskApi(props.resourceId)
    .then(() => {
      router.push(backRoute.value)
    })
    .catch(() => {})
}

onMounted(() => {
  refreshResource()
})
</script>
