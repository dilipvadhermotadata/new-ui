<template>
  <FlotoFixedView :gutter="0">
    <MRow :gutter="0" class="px-4">
      <MCol :lg="8" :sm="10" auto-size>
        <FlotoPageHeader
          use-divider
          :use-padding="false"
          :back-link="backRoute"
          :title="t('value_model', { value: t(formData.id ? 'edit' : 'create') })"
        >
          <template #after-title>
            <div class="inline-flex justify-end">
              <MButton id="create-update-sla-btn" :loading="processing" @click="triggerSubmit">
                {{ t(formData.id ? 'update' : 'create') }}
              </MButton>
              <FlotoLink id="cancel-btn" :to="backRoute" as-button variant="default">
                {{ t('cancel') }}
              </FlotoLink>
            </div>
          </template>
        </FlotoPageHeader>
      </MCol>
    </MRow>
    <FlotoScrollView v-floto-popup-scroll>
      <MRow :gutter="0" class="mb-4 px-4">
        <MCol :lg="8" :sm="10" auto-size>
          <FlotoForm ref="flotoFormRef" @submit="handleSubmit">
            <FlotoFormItem
              id="sla-name-input"
              v-model="formData.name"
              :label="`${t('name')}`"
              :placeholder="t('name')"
              rules="required|short_text"
            />
            <FlotoFormItem v-if="showModuleSelection" :label="t('module')">
              <FlotoModuleSelector
                v-model="formData.moduleName"
                confirm
                :disabled="Boolean(formData.id)"
                :available-modules="availableModules"
                @update:model-value="resetFormData"
              />
            </FlotoFormItem>
            <FlotoFormItem
              id="description-input"
              v-model="formData.description"
              :rows="4"
              rules="description"
              :label="t('description')"
              :placeholder="t('description_instruction')"
              type="textarea"
            />
            <FlotoFormItem
              v-model="formData.states"
              :label="__t('state_transition', 2)"
              rules="required"
            >
              <MultipleFormItems
                v-model="formData.states"
                button-size="small"
                :default-data="transitionStateDefaultData"
                :show-icon="false"
                :add-btn-text="t('add_state_transition')"
              >
                <template v-slot:add-item="{ add }">
                  <div class="mt-2">
                    <FlotoAnchorLink
                      :aria-label="t('add_state_transition')"
                      class="flex items-center"
                      @click="add"
                    >
                      <MIcon name="plus-circle" class="mr-1" />
                      {{ t('add_state_transition') }}
                    </FlotoAnchorLink>
                  </div>
                </template>
                <template v-slot="{ item, remove }">
                  <MRow class="items-center">
                    <MCol :size="12">
                      <div class="bordered border-neutral-lighter rounded p-2">
                        <MRow class="items-center">
                          <div class="px-2 w-full flex items-center">
                            <MCol :size="6">
                              <div>
                                <FlotoFormItem
                                  v-model="item.from"
                                  :label="`${__t('from_state')}`"
                                  :vid="`${item.guid}-from-key`"
                                  rules="required|nonzero"
                                >
                                  <FlotoStatusPicker
                                    v-model="item.from"
                                    :allow-clear="false"
                                    as-input
                                    :get-popup-container="getPopupContainer"
                                    :hidden-options-keys="item.to ? [item.to] : []"
                                    :module-name="formData.moduleName"
                                  />
                                </FlotoFormItem>
                              </div>
                            </MCol>
                            <MCol :size="5">
                              <div>
                                <FlotoFormItem
                                  v-model="item.to"
                                  :label="`${__t('to_state')}`"
                                  :vid="`${item.guid}-to-key`"
                                  rules="required|nonzero"
                                >
                                  <FlotoStatusPicker
                                    v-model="item.to"
                                    :allow-clear="false"
                                    :get-popup-container="getPopupContainer"
                                    :hidden-options-keys="item.from ? [item.from] : []"
                                    as-input
                                    :module-name="formData.moduleName"
                                  />
                                </FlotoFormItem>
                              </div>
                            </MCol>
                            <MCol :size="1" class="!flex !justify-end">
                              <MButton
                                variant="transparent"
                                class="small-icon-button remove-action ml-2 !relative"
                                style="top: 5px"
                                @click="remove"
                              >
                                <MIcon id="remove-condition-icon" name="times" />
                              </MButton>
                            </MCol>
                          </div>

                          <MCol :size="12">
                            <QualificationList
                              v-model="item.qualifications"
                              :module-name="formData.moduleName"
                              :parent-id="formData.parentId"
                              :qualification-options="qualificationOptions"
                            />
                          </MCol>
                        </MRow>
                      </div>
                    </MCol>
                    <MCol :size="12">
                      <MDivider light-variant />
                    </MCol>
                  </MRow>
                </template>
              </MultipleFormItems>
            </FlotoFormItem>
            <template #submit>
              <span />
            </template>
          </FlotoForm>
        </MCol>
      </MRow>
    </FlotoScrollView>
  </FlotoFixedView>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
import { usePreferenceComputed } from '@/state/preference/helpers'
import { useStatusMethods } from '@/state/status/helpers'
import QualificationList from '@components/qualification/qualification-list.vue'
import MultipleFormItems from '@components/multiple-form-item.vue'
import { popupAtBody as getPopupContainer } from '@/utils/popup'

defineOptions({ name: 'ChangeModelForm' })

const props = defineProps({
  defaultValue: { type: Object, required: true },
  supportData: { type: Object, required: true },
  processing: { type: Boolean, default: false },
  backRoute: { type: Object, required: true },
})

const emit = defineEmits(['save', 'module-change'])

const { t, __t } = useI18n()
const router = useRouter()
const { myAllowedModules } = usePreferenceComputed()
const { fetch: fetchStatus } = useStatusMethods()

const flotoFormRef = ref(null)
const formData = ref({
  ...props.defaultValue,
})
const availableModules = ref([])

const transitionStateDefaultData = {
  qualifications: {
    operators: [],
    groups: [],
  },
}

const showModuleSelection = computed(() => {
  if (formData.value.moduleName === Constants.SERVICE_CATALOG) {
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

// created() equivalent — permission checks
if (!props.defaultValue.moduleName) {
  router.replace({ name: '404' })
} else {
  if (
    props.defaultValue.moduleName === Constants.REQUEST &&
    myAllowedModules.value.indexOf('admin.request_management') === -1
  ) {
    router.replace({ name: '404' })
  }
  if (
    props.defaultValue.moduleName === Constants.PROBLEM &&
    myAllowedModules.value.indexOf('admin.problem_management') === -1
  ) {
    router.replace({ name: '404' })
  }
  if (
    props.defaultValue.moduleName === Constants.CHANGE &&
    myAllowedModules.value.indexOf('admin.change_management') === -1
  ) {
    router.replace({ name: '404' })
  }
  if (
    props.defaultValue.moduleName === Constants.RELEASE &&
    myAllowedModules.value.indexOf('admin.release_management') === -1
  ) {
    router.replace({ name: '404' })
  }
  const modules = []
  if (myAllowedModules.value.indexOf('admin.request_management') >= 0) {
    modules.push(Constants.REQUEST)
  }
  if (myAllowedModules.value.indexOf('admin.problem_management') >= 0) {
    modules.push(Constants.PROBLEM)
  }
  if (myAllowedModules.value.indexOf('admin.change_management') >= 0) {
    modules.push(Constants.CHANGE)
  }
  if (myAllowedModules.value.indexOf('admin.release_management') >= 0) {
    modules.push(Constants.RELEASE)
  }
  availableModules.value = modules

  // Fetch status options for current module
  fetchStatus(formData.value.moduleName)
}

// Re-fetch status when module changes
watch(
  () => formData.value.moduleName,
  (newModule) => {
    if (newModule) {
      fetchStatus(newModule)
    }
  }
)

function triggerSubmit() {
  flotoFormRef.value?.submit()
}

function handleSubmit() {
  const data = {
    ...formData.value,
  }
  emit('save', data)
}

function resetFormData() {
  formData.value = {
    ...props.defaultValue,
    moduleName: formData.value.moduleName,
  }
  emit('module-change', formData.value.moduleName)
}
</script>
