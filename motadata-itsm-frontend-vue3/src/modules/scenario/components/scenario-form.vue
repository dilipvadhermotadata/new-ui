<template>
  <FlotoFixedView>
    <div class="flex flex-col h-full">
      <div class="flex-shrink-0">
        <MRow :gutter="0" class="px-4">
          <MCol :lg="8" :sm="10" auto-size>
            <FlotoPageHeader
              use-divider
              :use-padding="false"
              :back-link="backRoute"
              :title="`${scenario.id ? t('edit_module', { module: t('scenario') }) : t('create_module', { module: t('scenario') })}`"
            >
              <template v-slot:after-title>
                <div class="inline-flex justify-end">
                  <MButton id="create-update-btn" :loading="processing" @click="submitForm">
                    {{ t(scenario.id ? 'update' : 'create') }}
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
          <FlotoForm ref="formRef" @submit="handleSubmit">
            <MRow :gutter="0" class="mb-4 px-4">
              <MCol :lg="8" :sm="10" auto-size>
                <FlotoFormItem
                  id="name-input"
                  v-model="scenario.name"
                  :placeholder="t('name')"
                  rules="required|short_text"
                  :label="t('scenario_name')"
                />
                <FlotoFormItem id="technician-access-level" :label="tc('technician_access_level')">
                  <FlotoTechnicianPicker
                    v-model="scenario.technicians"
                    mandatory-selection
                    as-input
                    multiple
                  />
                </FlotoFormItem>
                <FlotoFormItem
                  id="technician-group-access-level"
                  :label="tc('technician_group_access_level')"
                >
                  <FlotoTechnicianGroupPicker
                    v-model="scenario.technicianGroups"
                    mandatory-selection
                    as-input
                    multiple
                  />
                </FlotoFormItem>
                <FlotoFormItem
                  id="description-input"
                  v-model="scenario.description"
                  rules="required|description"
                  :rows="4"
                  :label="t('description')"
                  :placeholder="t('description_instruction')"
                  type="textarea"
                />
                <FlotoFormItem :label="tc('condition')">
                  <QualificationList
                    ref="qualificationList"
                    :module-name="scenario.moduleName"
                    :parent-id="scenario.parentId"
                    :model-value="scenario.qualifications?.groups || []"
                    :operators="scenario.qualifications?.operators || []"
                    :qualification-options="qualificationOptions"
                  />
                </FlotoFormItem>
                <MDivider />
                <FlotoFormItem :label="tc('action')">
                  <ActionList
                    v-model="scenario.actions"
                    :module-name="scenario.moduleName"
                    :action-options="actionOptions"
                    :parent-id="route.params.id"
                    :use-cc-email="true"
                  />
                </FlotoFormItem>
                <MDivider />
              </MCol>
            </MRow>
            <template v-slot:submit>
              <span />
            </template>
          </FlotoForm>
        </FlotoScrollView>
      </div>
    </div>
  </FlotoFixedView>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import constants from '@/constants'
import { useWorkflowPickerDataLoader } from '@/components/workflow/composables/useWorkflowPickerDataLoader'
import ActionList from '@/components/action/action-list.vue'
import QualificationList from '@components/qualification/qualification-list.vue'

defineOptions({ name: 'ScenarioForm' })

const { t, tc } = useI18n()
const route = useRoute()
const { ensurePickerData, ensurePickerDataForActions } = useWorkflowPickerDataLoader()

const props = defineProps({
  defaultValue: { type: Object, required: true },
  supportData: { type: Object, required: true },
  processing: { type: Boolean, default: false },
  backRoute: { type: Object, required: true },
})

const emit = defineEmits(['save', 'module-change'])

const scenario = ref({ ...props.defaultValue })

// Load data for form-level pickers (technician & group access level fields)
ensurePickerData(['technician', 'technicianGroup'], scenario.value.moduleName || constants.REQUEST)

// Pre-load all picker data needed by action and qualification options
watch(
  () => props.supportData,
  (data) => {
    if (!data) return
    const moduleName = scenario.value.moduleName || constants.REQUEST

    // Load picker data for all action inputTypes
    if (data.actions && data.actions.length) {
      ensurePickerDataForActions(data.actions, moduleName)
    }

    // Load picker data for all qualification inputTypes
    if (data.qualifications && data.qualifications.length) {
      const qualInputTypes = [
        ...new Set(
          data.qualifications
            .map((q) => q.inputType)
            .filter(
              (t) => t && t !== 'dropdown' && t !== 'text' && t !== 'textarea' && t !== 'number'
            )
        ),
      ]
      if (qualInputTypes.length > 0) {
        ensurePickerData(qualInputTypes, moduleName)
      }
    }
  },
  { immediate: true }
)

const qualificationList = ref(null)
const formRef = ref(null)

// Submit button lives in the fixed header, outside FlotoForm — trigger via ref
function submitForm() {
  formRef.value?.submit()
}

const showModuleSelection = computed(() => {
  if (scenario.value.moduleName === constants.SERVICE_CATALOG) {
    return false
  }
  return true
})

const qualificationOptions = computed(() => {
  return props.supportData.qualifications || []
})

const actionOptions = computed(() => {
  return props.supportData.actions || []
})

function handleSubmit() {
  const data = {
    ...scenario.value,
    qualifications: qualificationList.value.collectQualifications(),
  }
  emit('save', data)
}
</script>
