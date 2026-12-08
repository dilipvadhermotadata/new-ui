<template>
  <FlotoAnchorLink :aria-label="tc('filter', 2)" @click="trigger">
    <slot>
      <MTooltip>
        <template #trigger>
          <MIcon name="filter" />
        </template>
        {{ tc('filter', 2) }}
      </MTooltip>
    </slot>
    <FlotoDrawerForm
      ref="drawer"
      width="60%"
      :open="isDrawerOpen"
      @cancel="cancelAction"
      @submit="handleSubmit"
    >
      <template #header> {{ tc('filter', 2) }} </template>
      <FlotoFormItem id="inclusion-qualifications-input" :label="`${tc('include_rule', 2)}`">
        <QualificationList
          ref="qualificationList"
          v-model="formValue.inclusionQualifications"
          :module-name="Constants.REQUEST"
          :operators="formValue.inclusionQualifications.operators"
          :qualification-options="qualificationOptions"
        />
      </FlotoFormItem>
      <MDivider />
      <FlotoFormItem id="exclusion-qualifications-input" :label="`${tc('exclude_rule', 2)}`">
        <QualificationList
          ref="qualificationList"
          v-model="formValue.exlusionQualifications"
          :module-name="Constants.REQUEST"
          :operators="formValue.exlusionQualifications.operators"
          :qualification-options="qualificationOptions"
        />
      </FlotoFormItem>
      <template #actions="{ submit, hide, processing }">
        <MButton id="save-btn" :loading="processing" @click="submit">
          {{ tc('save') }}
        </MButton>
        <MButton id="cancel-btn" variant="default" @click="hide">
          {{ tc('cancel') }}
        </MButton>
      </template>
    </FlotoDrawerForm>
  </FlotoAnchorLink>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import QualificationList from '@components/qualification/qualification-list.vue'
import Constants from '@constants'

defineOptions({ name: 'RemoteOfficeQaulificationDrawer' })

const props = defineProps({
  qualificationOptions: { type: Array, default: () => [] },
  modelValue: { type: Object, default: () => ({}) },
})

const emit = defineEmits(['update:model-value', 'update:open'])
const { t, tc } = useI18n()
const isDrawerOpen = ref(false)
const qualificationData = ref(
  Object.assign(
    {
      inclusionQualifications: { groups: [], operators: [] },
      exlusionQualifications: { groups: [], operators: [] },
    },
    props.modelValue
  )
)

const formValue = computed({
  get() {
    return qualificationData.value
  },
  set(value) {
    qualificationData.value = value
  },
})

function trigger() {
  setTimeout(() => {
    isDrawerOpen.value = true
  }, 400)
}

function cancelAction() {
  isDrawerOpen.value = false
}

function handleSubmit() {
  emit('update:model-value', formValue.value)
  isDrawerOpen.value = false
}
</script>
