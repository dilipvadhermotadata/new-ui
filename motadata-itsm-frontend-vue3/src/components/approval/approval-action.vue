<template>
  <div>
    <FlotoDrawerForm
      v-if="allowManualCreation"
      width="50%"
      :open="actualShow"
      @cancel="cancelAction"
      @submit="handleCreateApproval"
    >
      <template v-slot:header>
        <span class="text-neutral">
          {{ t('create_approval') }}
        </span>
      </template>
      <!-- <MAffix> -->
      <FlotoFormItem
        v-if="formData.actions.length > 1"
        v-model="formData.subject"
        style="display: block !important"
        :label="t('name')"
        :placeholder="t('name')"
        rules="required"
      />
      <!-- </MAffix> -->
      <div class="flex flex-1 min-h-0">
        <!-- Sidebar Stepper -->
        <div class="flex flex-col items-center pt-2 pr-2 border-right sticky top-0">
          <div
            v-for="(action, index) in formData.actions"
            :key="action.guid"
            style="padding-block: 6px"
            class="approval-stage w-full mb-2 rounded-lg px-4 flex flex-row items-center cursor-pointer bordered border-neutral-lighter"
            :class="[selectedStage === index ? 'active' : '']"
            @click="selectedStage = index"
          >
            <div class="flex-1 mr-2">
              <div
                :class="[
                  'font-semibold',
                  selectedStage === index ? 'text-primary' : 'text-neutral',
                ]"
              >
                {{ t('stage_number', { number: index + 1 }) }}
              </div>
              <div class="text-sm text-light">
                {{ approvalTypeLabel(action.approvalType) }}
              </div>
            </div>
            <template v-if="formData.actions.length > 1 && index !== 0">
              <MIcon
                name="lucide-trash-2"
                size="lg"
                class="text-secondary-red mr-2 cursor-pointer approval-trash-icon"
                @click.stop="handleRemoveApprovalAction(action.guid)"
              />
            </template>
            <MIcon name="lucide-chevron-right" size="sm" class="text-light ml-2" />
          </div>
          <!-- Add Stage Button -->
          <div
            v-if="canAddAction"
            id="add-stage-btn"
            class="text-neutral w-full rounded-md px-4 py-1 flex items-center justify-center bordered border-neutral-lighter cursor-pointer mt-2"
            style="min-height: 30px"
            @click="addNewApproval"
          >
            <MIcon name="lucide-plus" class="mr-2" />
            <span>{{ t('add_stage') }}</span>
          </div>
        </div>
        <!-- Stage Form -->
        <div class="flex-1 min-h-0 overflow-auto">
          <div v-if="formData.actions[selectedStage]">
            <div class="flex items-center flex-wrap rounded">
              <div class="flex-1 p-2 w-full mb-2">
                <ApprovalActionInput
                  :key="formData.actions[selectedStage].guid"
                  v-model="formData.actions[selectedStage]"
                  :module-name="moduleName"
                  :action-input-index="selectedStage"
                  :service-catalog-id="serviceCatalogId"
                  @remove="handleRemoveApprovalAction(formData.actions[selectedStage].guid)"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
      <template v-slot:actions="{ submit, hide }">
        <div class="flex items-center justify-between custom-actions">
          <FlotoFormItem
            id="run-approval-workflow-on-create"
            class="mb-0"
            :validation-label="t('run_approval_workflow_on_create')"
          >
            <MCheckbox
              :checked="formData.runWorkFlow"
              @change="(val) => (formData.runWorkFlow = val)"
            >
              {{ tc('run_approval_workflow_on_create') }}
            </MCheckbox>
          </FlotoFormItem>
          <div class="mb-4">
            <MButton id="create-btn" :loading="creatingApproval" @click="submit">
              {{ t('create') }}
            </MButton>
            <MButton
              id="skip-btn"
              variant="neutral"
              class="!mx-1"
              :loading="generatingApproval"
              @click="generateApproval"
            >
              {{ t('skip') }}
            </MButton>
            <MButton id="cancel-btn" variant="default" @click="hide">
              {{ t('cancel') }}
            </MButton>
          </div>
        </div>
      </template>
    </FlotoDrawerForm>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, nextTick, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { generateId } from '@/utils/id'
import { getApprovalSettingApi } from '@/modules/approval/approval-api'
import { generateApprovalApi, createApprovalApi } from './approval-api'
import Config from './config'
import ApprovalActionInput from './components/approval-action-input.vue'

defineOptions({ name: 'ApprovalAction' })

// Props
const props = defineProps({
  moduleName: { type: String, required: true },
  parentId: { type: Number, required: true },
  resourceName: { type: String, required: true },
  serviceCatalogId: { type: Number, default: undefined },
  show: { type: Boolean, required: true },
})

// Emits
const emit = defineEmits(['update:show', 'done'])

const { t, tc } = useI18n()

// Data
const allowManualCreation = ref(null)
const creatingApproval = ref(false)
const generatingApproval = ref(false)
const selectedStage = ref(0)
const formData = ref({
  actions: [
    {
      guid: generateId(),
      approvalType: 'unanimous',
      subject: `Approval Required for - ${props.resourceName}`,
    },
  ],
  runWorkFlow: true,
})

// Computed
const canAddAction = computed(() => formData.value.actions.length < Config.MAX_LEVEL)

const actualShow = computed(() => props.show && allowManualCreation.value === true)

watch(
  () => props.show,
  async (newValue) => {
    if (!newValue) {
      return
    }
    // Settings may not have resolved yet if the drawer is opened right after mount
    if (allowManualCreation.value === null) {
      await setApprovalSettings()
    }
    if (allowManualCreation.value === false) {
      emit('update:show', false)
      generateApproval()
    }
  }
)

// Methods
const cancelAction = () => {
  emit('update:show', false)
  formData.value = {
    actions: [
      {
        guid: generateId(),
        approvalType: 'unanimous',
        subject: `Approval Required for - ${props.resourceName}`,
      },
    ],
    runWorkFlow: true,
  }
  selectedStage.value = 0
}

const setApprovalSettings = async () => {
  try {
    const data = await getApprovalSettingApi()
    allowManualCreation.value = data.allowToCreateManualApproval === true
  } catch {
    allowManualCreation.value = false
  }
}

const generateApproval = async () => {
  generatingApproval.value = true
  try {
    await generateApprovalApi(props.moduleName, props.parentId)
    emit('update:show', false)
    emit('done')
  } finally {
    generatingApproval.value = false
  }
}

const handleCreateApproval = async () => {
  creatingApproval.value = true
  try {
    await createApprovalApi(props.moduleName, props.parentId, formData.value)
    formData.value = {
      actions: [
        {
          guid: generateId(),
          approvalType: 'unanimous',
          subject: `Approval Required for - ${props.resourceName}`,
        },
      ],
      runWorkFlow: true,
    }
    emit('update:show', false)
    emit('done')
  } finally {
    creatingApproval.value = false
  }
}

const addNewApproval = () => {
  let replaceSubject = false
  if (formData.value.actions.length === 1) {
    replaceSubject = true
  }
  formData.value = {
    ...formData.value,
    ...(replaceSubject ? { subject: formData.value.actions[0].subject } : {}),
    actions: [
      ...formData.value.actions,
      {
        guid: generateId(),
        approvalType: 'unanimous',
        subject: `Approval Required for - ${props.resourceName}`,
      },
    ],
    runWorkFlow: true,
  }
  nextTick(() => {
    selectedStage.value = formData.value.actions.length - 1
  })
}

const handleRemoveApprovalAction = (guid) => {
  let replaceSubject = false
  if (formData.value.actions.length === 2) {
    replaceSubject = true
  }
  const actions = formData.value.actions.filter((a) => a.guid !== guid)
  formData.value = {
    ...formData.value,
    ...(replaceSubject ? { subject: actions[0].subject } : {}),
    actions,
  }
  if (selectedStage.value >= actions.length) {
    selectedStage.value = actions.length - 1
  }
}

const approvalTypeLabel = (type) => {
  const map = {
    unanimous: t('unanimous'),
    majority: t('majority'),
    anyone: t('anyone'),
    first_approval: t('first_approval'),
  }
  return map[type] || type
}

// Lifecycle
onMounted(() => {
  // Pre-load approval settings to avoid delay when opening drawer
  setApprovalSettings()
})
</script>

<style lang="less" scoped>
.approval-stage {
  min-width: 160px;

  &:hover {
    background: var(--neutral-lightest);
    border: 1px solid var(--neutral-lighter);
  }

  &.active {
    background: var(--primary-faded-bg);
    border: 1px solid var(--neutral-regular);
  }

  .approval-trash-icon {
    pointer-events: none;
    opacity: 0;
    transition: opacity 0.2s;
  }

  &:hover .approval-trash-icon {
    pointer-events: auto;
    opacity: 1;
  }
}

.custom-actions {
  position: absolute;
  right: 0;
  bottom: 0;
  left: 20px;
  display: flex;
  align-items: center;
  justify-content: space-between !important;
  background-color: transparent;
}
</style>
