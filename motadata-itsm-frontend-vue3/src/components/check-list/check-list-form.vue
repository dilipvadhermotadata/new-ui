<template>
  <MPopover
    v-if="canUpdateTask(resource.moduleName)"
    ref="mPopoverRef"
    trigger="click"
    placement="bottomLeft"
    :overlay-style="{ minWidth: '450px' }"
    v-model:open="isPopoverOpen"
    @show="handleShow"
    @hide="handleHide"
  >
    <template #trigger="{ show, hide, toggle }">
      <a class="flex items-center mb-4 cursor-pointer" @click="toggle">
        <MIcon name="plus-circle" size="lg" class="mr-1"></MIcon>
        {{ t('add_check_list') }}
      </a>
    </template>
    <template #content>
      <FlotoForm ref="form" layout="vertical" @submit="onSubmit">
        <FlotoFormItem
          v-model="status.name"
          auto-focus
          rules="required|short_text"
          :label="t('name')"
          :placeholder="t('name')"
        />
        <template #submit>
          <MButton type="submit" variant="primary" class="mr-2 m-1">
            {{ t('save') }}
          </MButton>
          <MButton variant="default" @click="hide">
            {{ t('cancel') }}
          </MButton>
        </template>
      </FlotoForm>
    </template>
  </MPopover>
</template>

<script setup>
import { useTaskPermissions } from '@/composables/useTaskPermission'
import { useI18n } from '@/composables/useI18n'
import { ref } from 'vue'
const { canUpdateTask } = useTaskPermissions()
const { t, tc } = useI18n()

const props = defineProps({
  resource: {
    type: Object,
    required: true,
  },
  moduleName: {
    type: String,
    required: true,
  },
})

// Define emits
const emit = defineEmits(['submit'])

// Reactive state
const status = ref({})
const mPopoverRef = ref(null)
const form = ref(null)
const isPopoverOpen = ref(false)

// Methods
const hide = () => {
  isPopoverOpen.value = false
  status.value = {}
}

const handleShow = () => {
  // Reset form when popover opens
  status.value = {}
}

const handleHide = () => {
  // Clean up when popover closes
  status.value = {}
}

const onSubmit = () => {
  emit('submit', status.value)
  hide()
}
</script>
