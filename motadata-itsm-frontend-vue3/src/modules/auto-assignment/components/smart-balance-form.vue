<template>
  <MRow>
    <MCol :size="12">
      <FlotoFormItem id="excluded-technicians" :label="tc('excluded_technician', 2)">
        <FlotoTechnicianPicker v-model="technicians" as-input multiple />
      </FlotoFormItem>
    </MCol>
    <!-- <MCol :size="6">
      <FlotoFormItem :label="t('default_assigned_to')">
        <FlotoTechnicianPicker v-model="assignee" required as-input />
      </FlotoFormItem>
    </MCol>

    <MCol :size="12">
      <div class="text-neutral mb-3">
        {{ __t('when_support_level_changed') }}
      </div>
      <div class="text-neutral flex mb-2">
        <div class="mr-2">
          <MSwitch :checked="supportLevelOnly" @change="supportLevelOnly = $event" />
        </div>
        {{ __t('support_level_only') }}
      </div>
      <div class="text-neutral flex mb-2">
        <div class="mr-2">
          <MSwitch :checked="supportLevelAndGroup" @change="supportLevelAndGroup = $event" />
        </div>
        {{ __t('support_level_and_group') }}
      </div>
    </MCol>
    <MCol :size="12">
      <MDivider />
    </MCol>
    <MCol :size="12">
      <div class="text-neutral mb-3">
        {{ __t('when_group_changed') }}
      </div>
      <div class="text-neutral flex mb-2">
        <div class="mr-2">
          <MSwitch :checked="groupOnly" @change="groupOnly = $event" />
        </div>
        {{ __t('group_only') }}
      </div>
      <div class="text-neutral flex mb-2">
        <div class="mr-2">
          <MSwitch :checked="groupAndSupportLevel" @change="groupAndSupportLevel = $event" />
        </div>
        {{ __t('group_and_support_level') }}
      </div>
    </MCol> -->
  </MRow>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'SmartBalanceForm' })

const { tc } = useI18n()

const props = defineProps({
  modelValue: { type: Object, required: true },
})

const emit = defineEmits(['update:modelValue'])

const technicians = computed({
  get() {
    return props.modelValue && props.modelValue.excludedTechnicians
  },
  set(excludedTechnicians) {
    emit('update:modelValue', { ...props.modelValue, excludedTechnicians })
  },
})
// const assignee = computed({
//   get() {
//     return props.modelValue && props.modelValue.assignee
//   },
//   set(assignee) {
//     emit('update:modelValue', { ...props.modelValue, assignee })
//   },
// })
// const supportLevelOnly = computed({
//   get() {
//     return props.modelValue && props.modelValue.supportLevelOnly
//   },
//   set(supportLevelOnly) {
//     emit('update:modelValue', { ...props.modelValue, supportLevelOnly })
//   },
// })
// const supportLevelAndGroup = computed({
//   get() {
//     return props.modelValue && props.modelValue.supportLevelAndGroup
//   },
//   set(supportLevelAndGroup) {
//     emit('update:modelValue', { ...props.modelValue, supportLevelAndGroup })
//   },
// })
// const groupOnly = computed({
//   get() {
//     return props.modelValue && props.modelValue.groupOnly
//   },
//   set(groupOnly) {
//     emit('update:modelValue', { ...props.modelValue, groupOnly })
//   },
// })
// const groupAndSupportLevel = computed({
//   get() {
//     return props.modelValue && props.modelValue.groupAndSupportLevel
//   },
//   set(groupAndSupportLevel) {
//     emit('update:modelValue', { ...props.modelValue, groupAndSupportLevel })
//   },
// })
</script>
