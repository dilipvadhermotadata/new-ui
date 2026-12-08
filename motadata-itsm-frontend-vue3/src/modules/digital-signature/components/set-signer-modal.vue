<template>
  <MModal
    :open="open"
    :width="480"
    centered
    closable
    overlay-class-name="set-signer-modal collapse-modal"
    :mask-closable="true"
    @cancel="handleCancel"
    @hide="handleCancel"
  >
    <template #title>
      <h5 class="mb-0">{{ t('set_signer_to') }}</h5>
      <p class="text-sm text-neutral-lighter font-normal">
        {{ t('only_one_signer_can_be_selected') }}
      </p>
    </template>

    <FlotoForm class="set-signer-form" @submit.prevent>
      <FlotoFormItem :label="t('set_signer')" :model-value="formState.setSignerId">
        <FlotoRequesterPicker
          :key="'signer-' + resetKeys.setSignerId"
          :model-value="formState.setSignerId"
          as-input
          :placeholder="t('select_signer')"
          @update:model-value="onSetSignerChange($event)"
          @selected="onRequesterSelected"
        />
      </FlotoFormItem>
      <div class="flex items-center justify-center text-neutral-lighter text-sm">
        <span class="w-20 border-t border-neutral-lighter"></span>
        <span class="px-3">{{ t('or') }}</span>
        <span class="w-20 border-t border-neutral-lighter"></span>
      </div>
      <FlotoFormItem
        v-if="!isPurchase"
        :label="tc('from_user', 2)"
        :model-value="formState.formUserId"
      >
        <FlotoDropdownPicker
          :key="'fromUser-' + resetKeys.formUserId"
          :model-value="formState.formUserId"
          as-input
          searchable
          :options="fieldDetailsMapFromUsers"
          :placeholder="t('select_signer')"
          class="w-full"
          @update:model-value="onFromUserChange($event)"
        />
      </FlotoFormItem>
      <FlotoFormItem :label="''" :model-value="formState.formUserRole">
        <MRadioGroup
          :model-value="formState.formUserRole"
          :options="formUserRoleOptions"
          class="set-signer-modal__radio-group"
          @update:model-value="onFormUserRoleChange($event)"
        />
      </FlotoFormItem>
      <template #submit><span /></template>
    </FlotoForm>

    <template #footer>
      <div class="flex justify-end gap-2 w-full">
        <MButton variant="primary" :disabled="!activeMode" @click="handleAdd">
          {{ t('add') }}
        </MButton>
      </div>
    </template>
  </MModal>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { getSupportDataApi } from '@/modules/approval/approval-api.js'
import { useI18n } from '@/composables/useI18n'
import Constants from '@/constants'

const props = defineProps({
  open: { type: Boolean, default: false },
  module: { type: String, default: '' },
  resourceId: { type: [String, Number], default: null },
  signer: { type: Object, default: () => null },
  signerOptions: {
    type: Array,
    default: () => [],
  },
})

const isPurchase = computed(() => props.module === 'purchase')
const isContract = computed(() => props.module === 'contract')
const isPurchaseOrContract = computed(() => isPurchase.value || isContract.value)

const emit = defineEmits(['update:open', 'add'])

const { t, tc } = useI18n()

const formState = ref({
  setSignerId: undefined,
  formUserId: undefined,
  formUserRole: undefined,
})

/** Keys to force re-mount pickers when clearing their value */
const resetKeys = ref({ setSignerId: 0, formUserId: 0 })

/** Selected item from FlotoRequesterPicker (search fetches on demand; we capture on select) */
const selectedSystemUser = ref(null)

const formUserOptionsFromApi = ref([])

const fieldDetailsMapFromUsers = computed(() => formUserOptionsFromApi.value || [])

function hasValue(val) {
  return val != null && val !== '' && val !== 0
}

/** Only one of the three options can be active; this is which one has a value */
const activeMode = computed(() => {
  if (hasValue(formState.value.setSignerId)) {
    return 'setSigner'
  }
  if (hasValue(formState.value.formUserId)) {
    return 'fromUser'
  }
  if (hasValue(formState.value.formUserRole)) {
    return 'formUserRole'
  }
  return null
})

function onSetSignerChange(val) {
  formState.value.setSignerId = val
  if (hasValue(val)) {
    formState.value.formUserId = undefined
    formState.value.formUserRole = undefined
    resetKeys.value.formUserId++
  }
  if (!hasValue(val)) selectedSystemUser.value = null
}

/** Capture selected requester from picker (data is fetched on search; we get name/email here) */
function onRequesterSelected(data) {
  const item = Array.isArray(data) ? data[0] : data
  selectedSystemUser.value = item
    ? {
        id: item.id ?? item.value ?? item.key,
        name: item.name ?? item.text ?? item.label,
        email: item.email,
      }
    : null
}

function onFromUserChange(val) {
  formState.value.formUserId = val
  formState.value.setSignerId = undefined
  formState.value.formUserRole = undefined
  resetKeys.value.setSignerId++
}

function onFormUserRoleChange(val) {
  formState.value.formUserRole = val
  formState.value.setSignerId = undefined
  formState.value.formUserId = undefined
  resetKeys.value.setSignerId++
  resetKeys.value.formUserId++
}

/** Set Signer dropdown: from parent signerOptions */
const signerSelectOptions = computed(() =>
  (props.signerOptions || []).map((opt) => ({
    value: opt.value,
    text: opt.label ?? opt.name ?? String(opt.value),
  }))
)

async function fetchFormUserOptions() {
  if (!props.module || !props.open) return
  formUserOptionsFromApi.value = []
  try {
    const normalizedModule = props.module.replace(/-/g, '_')
    const id = normalizedModule === Constants.SERVICE_CATALOG ? props.resourceId : undefined
    const data = await getSupportDataApi(props.module, id)
    const fromUsers =
      (data?.actions || []).find((a) => (a.fieldDetailsMap?.fromUsers || []).length)
        ?.fieldDetailsMap?.fromUsers ?? []
    formUserOptionsFromApi.value = Array.isArray(fromUsers) ? fromUsers : []
  } catch {
    formUserOptionsFromApi.value = []
  }
}

/** MRadioGroup options for Form User role (label + value) */
const formUserRoleOptions = computed(() => {
  const allOptions = [
    { label: t('department_head'), value: 'department_head' },
    { label: t('manager_head'), value: 'requester_manager' },
    { label: t('assignee_manager'), value: 'assignee_manager' },
  ]
  if (isPurchaseOrContract.value) {
    return allOptions.filter((o) => o.value !== 'department_head' && o.value !== 'assignee_manager')
  }
  return allOptions
})

function resetForm() {
  formState.value = {
    setSignerId: undefined,
    formUserId: undefined,
    formUserRole: undefined,
  }
  selectedSystemUser.value = null
  resetKeys.value.setSignerId++
  resetKeys.value.formUserId++
}

function handleCancel() {
  emit('update:open', false)
}

function handleReset() {
  resetForm()
}

function buildSignerConfig() {
  const state = formState.value
  const mode = activeMode.value
  if (!mode) return null

  if (mode === 'setSigner' && state.setSignerId != null && state.setSignerId !== '') {
    const userId = Number(state.setSignerId) || state.setSignerId
    const fromPicker = selectedSystemUser.value
    const fromOptions = (props.signerOptions || []).find(
      (o) =>
        String(o.value) === String(state.setSignerId) || String(o.id) === String(state.setSignerId)
    )
    return {
      type: 'SystemUserSignerConfig',
      userId,
      displayLabel: fromPicker?.name ?? fromOptions?.label ?? fromOptions?.name ?? '',
      displayEmail: fromPicker?.email ?? fromOptions?.email ?? '',
    }
  }
  if (mode === 'fromUser' && state.formUserId != null && state.formUserId !== '') {
    const option = formUserOptionsFromApi.value.find(
      (o) => (o.key ?? o.value ?? o.id) === state.formUserId
    )
    return {
      type: 'CustomFieldSignerConfig',
      value: state.formUserId,
      customField: option.customField,
      displayLabel: option?.text ?? option?.label ?? option?.name,
      displayEmail: option?.email,
    }
  }
  if (mode === 'formUserRole' && state.formUserRole != null && state.formUserRole !== '') {
    const referenceUser = state.formUserRole
    const roleOption = formUserRoleOptions.value.find((o) => o.value === state.formUserRole)
    return {
      type: 'ReferencedUserSignerConfig',
      referenceUser,
      displayLabel: roleOption?.label ?? state.formUserRole,
    }
  }
  return null
}

function handleAdd() {
  const config = buildSignerConfig()
  if (!config) return
  emit('add', config)
  emit('update:open', false)
  resetForm()
}

watch(
  () => props.open,
  (isOpen) => {
    if (isOpen) {
      resetForm()
      if (props.module) fetchFormUserOptions()
    }
  }
)
</script>

<style scoped>
/* Form User: exactly 2 radios per row (override Ant’s default flex) */
:deep(.set-signer-modal__radio-group) {
  display: grid !important;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px 16px;
  width: 100%;
  max-width: 100%;
  box-sizing: border-box;
}

:deep(.set-signer-modal__radio-group .ant-radio-wrapper) {
  margin-inline-end: 0;
  color: var(--page-text-color, inherit);
  min-width: 0;
  overflow: hidden;
}

:deep(.set-signer-modal__radio-group .ant-radio-wrapper > span) {
  white-space: normal;
  word-break: break-word;
  overflow-wrap: break-word;
}
</style>
