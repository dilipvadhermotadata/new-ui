<template>
  <FlotoDrawerForm :open="open" @cancel="emit('hide')" @submit="onSubmit">
    <template #header>
      <span v-if="department.id">
        {{ t('edit_department') }}
      </span>
      <span v-if="parent">
        {{ t('add_sub_department_of', { department: parent.name }) }}
      </span>
      <span v-if="!department.id && !parent">{{ t('add_department') }}</span>
    </template>
    <FlotoFormItem
      id="name-input"
      v-model="department.name"
      :label="t('name')"
      :placeholder="t('name')"
      rules="required|short_text"
    />
    <FlotoFormItem
      id="description-input"
      v-model="department.description"
      :rows="4"
      rules="description"
      :label="t('description')"
      :placeholder="t('description')"
      type="textarea"
    />
    <FlotoFormItem
      id="department-head-picker"
      :label="__t('department_head')"
      :placeholder="__t('department_head')"
    >
      <FlotoRequesterPicker v-model="department.departmentHead" as-input />
    </FlotoFormItem>
    <template #actions="{ submit }">
      <MButton id="save-update-btn" :loading="processing" @click="submit">
        {{ department.id ? t('update') : t('save') }}
      </MButton>
      <MButton id="cancel-btn" variant="default" @click="() => emit('hide')">
        {{ t('cancel') }}
      </MButton>
    </template>
  </FlotoDrawerForm>
</template>

<script setup>
import { ref, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { createDepartmentApi, updateDepartmentApi } from '../department-api'

defineOptions({ name: 'DepartmentDrawer' })

const { t, __t } = useI18n()

const props = defineProps({
  open: { type: Boolean, default: false },
  parent: { type: Object, default: undefined },
  defaultValue: {
    type: Object,
    default() {
      return {}
    },
  },
})

const emit = defineEmits(['hide', 'add', 'update'])

const processing = ref(false)
const department = ref({ ...props.defaultValue })

watch(
  () => props.defaultValue,
  (newValue) => {
    department.value = { ...newValue }
  }
)

function onSubmit() {
  processing.value = true
  const fn = department.value.id ? updateDepartmentApi : createDepartmentApi
  const data = { ...department.value }
  if (props.parent) {
    data.parentId = props.parent.id
  }
  fn(data)
    .then((response) => {
      processing.value = false
      emit(department.value.id ? 'update' : 'add', response, props.parent)
      emit('hide')
      department.value = { ...props.defaultValue }
    })
    .finally(() => {
      processing.value = false
    })
}
</script>
