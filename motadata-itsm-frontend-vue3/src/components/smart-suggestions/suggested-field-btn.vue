<template>
  <MPopover
    v-model:open="popoverVisible"
    :destroy-tooltip-on-hide="false"
    trigger="click"
    placement="bottomRight"
    :overlay-style="{
      width: '350px',
      zIndex: 9990,
      'border-radius': '0.375rem',
    }"
    overlay-class-name="form-overlay"
  >
    <template #trigger>
      <a href="javascript:;">
        <MTooltip v-if="suggestedValues && suggestedFieldsMap.length">
          <template #trigger>
            <MButton shape="circle" variant="default" :style="successButtonStyle">
              <MIcon name="lightbulb-exclamation" size="md" />
            </MButton>
          </template>
          {{ t('suggested_fields') }}
        </MTooltip>
      </a>
    </template>
    <template #content>
      <h6>{{ t('suggested_fields') }}</h6>
      <div v-if="showSelectAllCheckbox" class="mb-1">
        <MCheckbox
          :checked="selectedFieldKeys.length === suggestedFieldsMap.length"
          @change="handleSelectAll"
        >
          {{ t('select_all') }}
        </MCheckbox>
      </div>
      <MCheckboxGroup v-model="selectedFieldKeys" class="!w-full">
        <MRow v-for="field in suggestedFieldsMap" :key="field.paramName" class="!min-w-full">
          <MCol>
            <MCheckbox :value="field.paramName" class="!my-1">
              {{ field.title }}:
              <span class="font-semibold">{{ field.key }}</span>
            </MCheckbox>
          </MCol>
        </MRow>
      </MCheckboxGroup>
      <MDivider class="my-1" />
      <MRow class="justify-end" :gutter="0">
        <MButton
          id="apply-btn"
          size="small"
          variant="primary"
          :loading="processing"
          :disabled="!selectedFieldKeys.length"
          @click="handleUpdate"
        >
          {{ t('apply') }}
        </MButton>
        <MButton id="cancel-btn" size="small" class="mx-2" variant="default" @click="handleCancel">
          {{ t('cancel') }}
        </MButton>
      </MRow>
    </template>
  </MPopover>
</template>

<script setup>
import { ref, computed, inject } from 'vue'
import { updateApi } from '@modules/ticket/ticket-api'
import { useUserGroupStore } from '@/state/user-group'
import { useCategoryStore } from '@/state/category'
import { useI18n } from '@/composables/useI18n'
import Constants from '@/constants'
import { getTagStyleFromColor, colors } from '@utils/color'
import { usePreferenceStore } from '@state/preference/preferenceStore'

// Props
const props = defineProps({
  resource: { type: Object, required: true },
  moduleName: { type: String, required: true },
})

// Emits
const emit = defineEmits(['refresh'])
const preferenceStore = usePreferenceStore()

const theme = computed(() => preferenceStore.theme)

// Injected context
const suggestedFieldValuesContext = inject('suggestedFieldValuesContext')

const userGroupStore = useUserGroupStore()
const categoryStore = useCategoryStore()
const { t } = useI18n()
const technicianGroupsOptions = computed(() => userGroupStore.technicianGroupsOptions)

const requestCategories = computed(() => {
  return categoryStore.getCategoriesByModule(Constants.REQUEST) || []
})

const successButtonStyle = computed(() => {
  return getTagStyleFromColor(colors.success, theme.value)
})
// Reactive state
const selectedFieldKeys = ref([])
const processing = ref(false)
const popoverVisible = ref(false)

// Computed properties
const suggestedFieldsMap = computed(() => {
  const suggestedCategory = requestCategories.value.find(
    (category) => category.id === (suggestedValues.value || {}).suggestedCategoryId
  )
  const suggestedTechnicianGroup = technicianGroupsOptions.value.find(
    (group) => group.key === (suggestedValues.value || {}).suggestedGroupId
  )
  return [
    {
      title: t('category'),
      paramName: 'categoryId',
      key: (suggestedCategory || {}).name,
      id: (suggestedCategory || {}).id,
      disabled: Boolean(
        !(suggestedCategory || {}).id ||
        !(suggestedValues.value || {}).suggestedCategoryId ||
        props.resource.categoryId
      ),
    },
    {
      title: t('technician_group'),
      paramName: 'groupId',
      key: (suggestedTechnicianGroup || {}).text,
      id: (suggestedTechnicianGroup || {}).key,
      disabled: Boolean(
        !(suggestedTechnicianGroup || {}).key ||
        !(suggestedValues.value || {}).suggestedGroupId ||
        props.resource.groupId
      ),
    },
  ].filter((i) => !i.disabled)
})

const suggestedValues = computed(() => {
  const fieldValue =
    ((suggestedFieldValuesContext || {}).suggestedFieldValues || []).find(
      (i) => i.refId === props.resource.id
    ) || {}
  return (fieldValue || {}).suggestedCategoryId || (fieldValue || {}).suggestedGroupId
    ? fieldValue
    : undefined
})

const showSelectAllCheckbox = computed(() => suggestedFieldsMap.value.length > 1)

// Computed: resolve selected keys back to full field objects
const selectedFields = computed(() =>
  suggestedFieldsMap.value.filter((f) => selectedFieldKeys.value.includes(f.paramName))
)

// Methods
const handleUpdate = () => {
  processing.value = true
  const fields = selectedFields.value.reduce(
    (obj, field) => Object.assign(obj, { [field.paramName]: field.id }),
    {}
  )
  updateApi(props.moduleName, {
    id: props.resource.id,
    ...fields,
  })
    .then(() => {
      emit('refresh')
      handleCancel()
    })
    .finally(() => {
      processing.value = false
    })
}

const handleCancel = () => {
  selectedFieldKeys.value = []
  popoverVisible.value = false
}

const handleSelectAll = (event) => {
  if (event) {
    selectedFieldKeys.value = suggestedFieldsMap.value.map((f) => f.paramName)
  } else {
    selectedFieldKeys.value = []
  }
}
</script>
