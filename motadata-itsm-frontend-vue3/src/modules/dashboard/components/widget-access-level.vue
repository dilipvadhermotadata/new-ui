<template>
  <MRow>
    <MCol :size="12">
      <div class="w-fit max-w-full">
        <FlotoFormItem
          id="widget-access-level-picker"
          v-model="level"
          rules="required"
          :label="t('widget_access_level')"
        >
          <MRadioGroup
            v-model="level"
            as-button
            variant="white"
            :disabled="disabled"
            :options="levelOptions"
          />
        </FlotoFormItem>
        <InfoHint v-if="hint">{{ hint }}</InfoHint>
      </div>
    </MCol>
    <template v-if="level === 'restricted'">
      <MCol :size="6">
        <FlotoFormItem
          id="technician-access-level-picker"
          v-model="value.userIds"
          :label="t('technician_access_level')"
        >
          <FlotoTechnicianPicker
            v-model="value.userIds"
            mandatory-selection
            :disabled="disabled"
            multiple
            as-input
            :additional-options="cxoUsers"
          />
        </FlotoFormItem>
      </MCol>
      <MCol :size="6">
        <FlotoFormItem
          id="technician-group-access-level-picker"
          v-model="value.groupIds"
          :label="t('technician_group_access_level')"
        >
          <FlotoTechnicianGroupPicker
            v-model="value.groupIds"
            mandatory-selection
            :disabled="disabled"
            multiple
            as-input
          />
        </FlotoFormItem>
      </MCol>
    </template>
  </MRow>
</template>

<script setup>
import InfoHint from '@/components/info-hint.vue'
import { ref, computed, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'WidgetAccessLevel' })

const props = defineProps({
  value: { type: Object, required: true },
  resetForm: { type: Function, required: true },
  disabled: { type: Boolean, default: false },
  cxoUsers: { type: Array, default: () => [] },
})

const { t } = useI18n()

const levelOptions = computed(() => [
  { value: 'public', text: t('public') },
  { value: 'private', text: t('private') },
  { value: 'restricted', text: t('restricted') },
])

// `accessLevel` is a real field now; a record without one (a free-text note, an unsaved
// form) reads it off the lists the way the server's migration did
const levelOf = (value) => {
  if (value.accessLevel) return value.accessLevel
  if (!value.id) return 'public'
  return (value.userIds || []).length || (value.groupIds || []).length ? 'restricted' : 'private'
}

const level = ref(levelOf(props.value))

// only re-read when a different record is loaded; re-deriving on every list change would
// fight the user while they edit the pickers
watch(
  () => props.value.id,
  () => (level.value = levelOf(props.value))
)

// sent explicitly: without it the server reads empty lists as private, not public
watch(
  level,
  (next) => {
    if (props.value.accessLevel === next) return
    const restricted = next === 'restricted'
    props.resetForm({
      ...props.value,
      accessLevel: next,
      userIds: restricted ? props.value.userIds || [] : [],
      groupIds: restricted ? props.value.groupIds || [] : [],
    })
  },
  { immediate: true }
)

const hint = computed(() => {
  const key = `access_hint_${level.value}`
  return t(key)
})
</script>
