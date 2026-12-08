<template>
  <AnnouncementForm :announcement="announcement" :affix-toolbar="false" allow-duration />
</template>

<script setup>
import { reactive, watch } from 'vue'
import AnnouncementForm from '@/modules/organization/components/announcement-form.vue'

defineOptions({ name: 'AnnouncementActionInput' })

const props = defineProps({
  modelValue: { type: Object, default: () => ({}) },
  moduleName: { type: String, default: undefined },
  subModuleName: { type: String, default: undefined },
  keywordPlacement: { type: String, default: 'bottomRight' },
  availableKeywords: { type: Object, default: undefined },
  allowedKeyword: { type: Boolean, default: true },
  fieldActionTypeMap: { type: Object, default: () => ({}) },
  fieldDetailsMap: { type: Object, default: () => ({}) },
})

const emit = defineEmits(['update:modelValue'])

// AnnouncementForm mutates announcement sub-properties directly
// (e.g. announcement.showOnSupportPortal = $event). A computed with a setter
// won't fire on sub-property mutation, so we use a local reactive object with
// dual-watch — see feedback_state_binding_computed_trap.md in memory.
const announcement = reactive({
  durationUnit: 'hours',
  ...(props.modelValue || {}),
})

// Parent → child: keep local reactive in sync when the parent pushes a new value.
watch(
  () => props.modelValue,
  (next) => {
    const incoming = next || {}
    // Reconcile keys: add/update from incoming, delete removed ones
    Object.keys(announcement).forEach((key) => {
      if (!(key in incoming)) delete announcement[key]
    })
    Object.keys(incoming).forEach((key) => {
      if (announcement[key] !== incoming[key]) {
        announcement[key] = incoming[key]
      }
    })
  },
  { deep: true }
)

// Child → parent: emit on any sub-property mutation
watch(
  announcement,
  (current) => {
    emit('update:modelValue', { ...current })
  },
  { deep: true }
)
</script>
