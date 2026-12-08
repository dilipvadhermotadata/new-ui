<template>
  <FlotoDrawerForm :open="open" @submit="handleSubmit" @cancel="handleCancel">
    <template v-slot:header>
      {{ t('add_relationship_to', { name: resource.name }) }}
    </template>

    <MRow>
      <MCol :size="12">
        <FlotoFormItem
          id="relationship-type-radio"
          v-model="formData.relationshipType"
          :label="tc('relationship_type')"
          rules="required"
        >
          <MRadioGroup
            v-model="formData.relationshipType"
            as-button
            :options="relationshipTypeOptions"
          />
        </FlotoFormItem>
      </MCol>
    </MRow>
    <MRow>
      <MCol :size="6">
        <FlotoFormItem
          id="relation-picker"
          v-model="formData.relationTypeId"
          :label="tc('relation')"
          rules="required"
        >
          <FlotoDropdownPicker
            v-model="formData.relationTypeId"
            searchable
            as-input
            :options="relationOptions"
          />
        </FlotoFormItem>
      </MCol>
    </MRow>
    <MRow>
      <MCol :size="6">
        <FlotoFormItem
          id="ci-type-picker"
          v-model="formData.destinationTypeId"
          class="w-full"
          :label="tc('ci_type')"
          rules="required|nonzero"
        >
          <FlotoCITypePicker v-model="formData.destinationTypeId" as-input />
        </FlotoFormItem>
      </MCol>
    </MRow>

    <template v-slot:actions="{ submit, hide }">
      <MRow>
        <MCol :size="12" class="text-right">
          <MButton id="add-btn" :loading="processing" @click="submit">{{
            tc(formData.relationId ? 'update' : 'add')
          }}</MButton>
          <MButton id="cancel-btn" variant="default" @click="hide">
            {{ tc('cancel') }}
          </MButton>
        </MCol>
      </MRow>
    </template>
  </FlotoDrawerForm>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useNotifications } from '@/composables/useNotifications'

defineOptions({ name: 'AddSuggestedRelationForm' })

const { t, tc, __tc } = useI18n()
const { errorNotification } = useNotifications()

const emit = defineEmits(['hide'])

const props = defineProps({
  createFn: { type: Function, required: true },
  resource: { type: Object, required: true },
  relationshipTypes: {
    type: Array,
    default() {
      return []
    },
  },
  defaultFormData: {
    type: Object,
    default() {
      return {}
    },
  },
})

const relationshipTypeOptions = [
  { value: 'direct', text: __tc('direct') },
  { value: 'inverse', text: __tc('inverse') },
]

const open = ref(true)
const processing = ref(false)
const formData = ref({ ...props.defaultFormData })
const renderCount = ref(0)

const relationOptions = computed(() => {
  const type = formData.value.relationshipType
  const options = props.relationshipTypes
  const prop = type === 'inverse' ? 'inverseName' : 'directName'
  return options.map((o) => ({ key: o.id, text: o[prop] }))
})

watch(
  () => formData.value.destinationModel,
  (newValue, oldValue) => {
    if (newValue !== oldValue) {
      formData.value = {
        ...formData.value,
        destinationId: undefined,
      }
    }
  }
)

function handleSubmit() {
  if (!formData.value.destinationTypeId) {
    errorNotification({
      message: t('error'),
      description: __tc('target_required'),
    })
    return
  }
  processing.value = true
  props
    .createFn(formData.value)
    .then(() => {
      open.value = false
      setTimeout(() => {
        emit('hide')
      }, 400)
    })
    .finally(() => {
      processing.value = false
    })
}

function handleCancel() {
  open.value = false
  setTimeout(() => {
    emit('hide')
  }, 400)
}
</script>
