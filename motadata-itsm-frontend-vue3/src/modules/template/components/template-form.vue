<template>
  <FlotoContentLoader :loading="currentLoading" skeleton="form">
    <FlotoFixedView v-if="!currentLoading" :gutter="0">
      <MRow :gutter="0" class="px-4">
        <MCol :lg="8" :sm="10" auto-size>
          <FlotoPageHeader
            use-divider
            :use-padding="false"
            :back-link="
              getModuleRoute('templates', '', {
                query: { type: moduleName },
              })
            "
            :title="
              t(defaultValue.id ? 'edit_value_template' : 'create_value_template', {
                value: tc(moduleName),
              })
            "
          >
            <template #after-title>
              <MButton id="create-btn" :loading="processing" @click="triggerSubmit">
                {{ t(defaultValue.id ? 'update' : 'create') }}
              </MButton>
              <FlotoLink
                id="cancel-btn"
                :to="
                  getModuleRoute('templates', '', {
                    query: { type: moduleName },
                  })
                "
                variant="default"
                as-button
              >
                {{ t('cancel') }}
              </FlotoLink>
            </template>
          </FlotoPageHeader>
        </MCol>
      </MRow>
      <FlotoScrollView>
        <MRow :gutter="0" class="px-4">
          <MCol :lg="8" :sm="10" auto-size>
            <FlotoForm ref="flotoFormRef" @submit="handleSubmit">
              <FlotoFormItem
                id="template-name"
                v-model="template.name"
                :label="t('template_name')"
                :placeholder="t('name')"
                rules="required|short_text"
              />

              <MRow :gutter="0" class="-mx-2">
                <MCol class="px-2 p" :lg="4">
                  <FlotoFormItem
                    id="technician-access-level-picker"
                    :label="t('template_technician_access_level')"
                  >
                    <FlotoTechnicianPicker
                      v-model="template.userIds"
                      mandatory-selection
                      multiple
                      as-input
                    />
                  </FlotoFormItem>
                </MCol>
                <MCol class="px-2" :lg="4">
                  <FlotoFormItem
                    id="technician-group-access-level-picker"
                    :label="t('template_technician_group_access_level')"
                  >
                    <FlotoTechnicianGroupPicker
                      v-model="template.groupIds"
                      mandatory-selection
                      multiple
                      as-input
                    />
                  </FlotoFormItem>
                </MCol>
              </MRow>
              <MRow v-if="moduleName === Constants.REQUEST" :gutter="0" class="-mx-2">
                <MCol class="px-2 p" :lg="4">
                  <FlotoFormItem
                    id="requester-access-level-picker"
                    :label="t('template_requester_access_level')"
                  >
                    <FlotoRequesterPicker
                      v-model="template.requesterUserIds"
                      mandatory-selection
                      multiple
                      as-input
                    />
                  </FlotoFormItem>
                </MCol>
                <MCol class="px-2" :lg="4">
                  <FlotoFormItem
                    id="requester-group-access-level-picker"
                    :label="t('template_requester_group_access_level')"
                  >
                    <FlotoRequesterGroupPicker
                      v-model="template.requesterGroupIds"
                      mandatory-selection
                      multiple
                      as-input
                    />
                  </FlotoFormItem>
                </MCol>
              </MRow>
              <FlotoFormItem
                id="template-description"
                v-model="template.templateDescription"
                rules="description"
                :label="t('template_description')"
                :rows="2"
                :placeholder="t('description_instruction')"
                type="textarea"
              />
              <MAffix :style="isDragging ? { pointerEvents: 'none' } : {}">
                <MTab v-model:activeKey="currentTab" class="affixed-tab">
                  <MTabPane
                    key="fields"
                    :tab="t('value_field', { value: tc(moduleName) })"
                    class="flex"
                  />
                  <MTabPane v-if="template.id" key="tasks" :tab="tc('task', 2)" class="flex" />
                </MTab>
              </MAffix>

              <div style="min-height: 300px" class="flex flex-col flex-1 my-4 !p-0">
                <div v-if="currentTab === 'fields'">
                  <FormConsumer
                    v-if="customFields.length"
                    ref="formRef"
                    :model-value="template"
                    :module-name="moduleName"
                    :form-fields="customFields"
                    :avoid-default-value="avoidDefaultValue"
                    :with-submit="false"
                    @change="handleTemplateChange"
                  />
                </div>
                <div v-if="currentTab === 'tasks'">
                  <TaskLists
                    v-if="template.id"
                    :module-name="moduleName"
                    :parent-id="template.id"
                  />
                </div>
              </div>
              <template #submit>
                <span />
              </template>
            </FlotoForm>
          </MCol>
        </MRow>
      </FlotoScrollView>
    </FlotoFixedView>
  </FlotoContentLoader>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import Pick from 'lodash/pick'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
import { useModules } from '@/composables/useModules'
import { useInitFormStores } from '@/composables/useInitFormStores'
import { useFormComputed } from '@/state/form/helpers'
import { flattenFields } from '@/data/form'
import { useRoute } from 'vue-router'
import FormConsumer from '@/components/form-consumer.vue'
import TaskLists from './task-list.vue'

defineOptions({ name: 'TemplateForm' })

const { t, tc } = useI18n()
const route = useRoute()
const { getModuleRoute } = useModules()

const props = defineProps({
  moduleName: { type: String, required: true },
  processing: { type: Boolean, required: true },
  avoidDefaultValue: { type: Boolean, required: true },
  loading: { type: Boolean, default: false },
  defaultValue: {
    type: Object,
    default() {
      return {}
    },
  },
})

const emit = defineEmits(['submit'])

const formComputed = useFormComputed()
const initFormStores = useInitFormStores()

const currentTab = ref(route.query.activeTab ? route.query.activeTab : 'fields')
const flotoFormRef = ref(null)
const isDragging = ref(false)
const template = ref({
  ...props.defaultValue,
})
const formLoading = ref(true)

onMounted(async () => {
  try {
    await initFormStores(props.moduleName)
  } catch (e) {
    // ignore
  } finally {
    formLoading.value = false
  }
})

const currentLoading = computed(() => {
  return formLoading.value || props.loading
})

const customFields = computed(() => {
  const fieldsFn = formComputed[`${props.moduleName}Fields`]
  if (!fieldsFn) {
    throw new Error(`Fields Not found for module ${props.moduleName}`)
  }
  return fieldsFn({
    exclude: [
      'template',
      'requester',
      'requesterid',
      'attachment',
      'due_by',
      'start_date',
      'end_date',
      'technicianid',
      'ccemail',
      'api',
    ],
    excludeEmptySection: false,
    stages:
      props.moduleName === Constants.RELEASE || props.moduleName === Constants.CHANGE
        ? ['all']
        : null,
  }).map((f) => ({
    ...f,
    fields: f.fields.map((sf) => ({ ...sf, required: false })),
    required: false,
  }))
})

function triggerSubmit() {
  flotoFormRef.value?.submit()
}

function handleSubmit() {
  let templateData = template.value
  if (template.value.id) {
    const visibleFormFields = flattenFields(customFields.value)
      .map((f) => (f.isSystemField ? f.paramName : f.id))
      .concat([
        'name',
        'userIds',
        'groupIds',
        'requesterUserIds',
        'requesterGroupIds',
        'templateDescription',
      ])
    templateData = {
      id: template.value.id,
      ...Pick(templateData, visibleFormFields),
    }
  }
  emit('submit', templateData)
}

function handleTemplateChange(c) {
  template.value = {
    ...template.value,
    ...c,
  }
}
</script>
