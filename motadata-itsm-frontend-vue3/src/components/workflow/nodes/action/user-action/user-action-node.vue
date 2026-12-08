<template>
  <div>
    <div class="mb-4">
      <FlotoFormItem :label="t('user_type')" rules="required" :model-value="userType">
        <FlotoDropdownPicker
          v-model="userType"
          as-input
          :placeholder="t('select_user_type')"
          :options="userTypeOptions"
        />
      </FlotoFormItem>
    </div>
    <FlotoContentLoader :loading="loading">
      <FlotoFormItem
        v-if="userType"
        :validation-label="t('workflowModule.action')"
        rules="required"
        :model-value="actions"
      >
        <UpdateActionList
          ref="actionListRef"
          v-model="actions"
          :action-options="actionOptions"
          :show-labels="true"
          :use-description="true"
          :module-name="userType"
          :sub-module-name="workflowContext.subModuleName"
          :value-size="6"
          :action-size="6"
          :is-requester="isRequester"
          @description-change="handleDescriptionChange"
        />
      </FlotoFormItem>
    </FlotoContentLoader>
  </div>
</template>

<script setup>
import { ref, computed, watch, inject, onMounted } from 'vue'
import { formatSetDescriptions } from '../set-description'
import { useI18n } from '@/composables/useI18n'
import { useLicenseComputed } from '@/state/license/helpers'
import { getSupportedActionsDataApi } from '@modules/advanced-workflow/advanced-workflow-api'
import UpdateActionList from '../update-action/update-action-list.vue'

defineOptions({ name: 'UserActionNode' })

const props = defineProps({
  modelValue: { type: Object, required: true },
  showLabels: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue', 'output-change', 'description-change'])

const { t, tc } = useI18n()

const canvasContext = inject('canvasContext')
const workflowContext = inject('workflowContext')

const { hasProjectRequesterLicense } = useLicenseComputed()

const userActionOptions = ref([])
const loading = ref(false)

const userTypeOptions = [
  { label: tc('technician', 1), value: 'technician' },
  { label: tc('requester', 1), value: 'requester' },
]

const node = computed(() => canvasContext.selectedNode)

const propKey = computed(() => node.value?.attributes?.nodeActionPropKey || 'create_entry')

const isRequester = computed(() => userType.value === 'requester')

function emitChange(payload) {
  emit('update:modelValue', payload)
}

const actions = computed({
  get() {
    return props.modelValue.actions
  },
  set(value) {
    emitChange({
      ...props.modelValue,
      actions: value,
      actionType: propKey.value === 'update_entry' ? 'updateRecordAction' : 'createRecordAction',
    })
  },
})

const userType = computed({
  get() {
    return props.modelValue.userType
  },
  set(value) {
    emitChange({
      ...props.modelValue,
      userType: value,
    })
  },
})

const actionOptions = computed(() => {
  if (!userType.value || !userActionOptions.value.length) {
    return []
  }

  return userActionOptions.value.filter((action) => {
    if (!action.supportedGroupTypes || !action.supportedGroupTypes.includes(propKey.value)) {
      return false
    }

    if (userType.value === 'requester' && action.value === 'roles') {
      return hasProjectRequesterLicense.value
    }

    return true
  })
})

watch(
  userType,
  (newVal, oldValue) => {
    if (newVal) {
      loading.value = true
      getSupportedActionsDataApi(newVal, null, null)
        .then((fetchedOptions) => {
          if (oldValue && oldValue !== newVal) {
            emitChange({
              ...props.modelValue,
              actions: [],
            })
          }
          userActionOptions.value = fetchedOptions
        })
        .catch(() => {
          userActionOptions.value = []
        })
        .finally(() => {
          loading.value = false
        })
    }
    outputChange()
  },
  { immediate: true }
)

onMounted(() => {
  outputChange()
})

function outputChange() {
  emit('output-change', {
    model: 'user',
    ...(userType.value && { userType: userType.value }),
    type: 'record',
  })
}

function handleDescriptionChange(descriptions) {
  emit('description-change', formatSetDescriptions(descriptions))
}
</script>
