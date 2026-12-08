<template>
  <MPopover
    ref="mPopoverRef"
    overlay-class-name="form-overlay"
    placement="bottomRight"
    :overlay-style="{ width: '300px' }"
    @openChange="onOpenChange"
  >
    <template #trigger>
      <MButton variant="transparent" class="text-neutral" :shadow="false" shape="circle">
        <MIcon name="trash-undo-alt" size="lg" class="text-secondary-green" />
      </MButton>
    </template>
    <template #content>
      <FlotoForm @submit="handleFormSubmit">
        <FlotoFormItem v-model="folderId" :label="t('folder')" rules="required">
          <FolderPicker v-model="folderId" />
        </FlotoFormItem>
        <template #submit>
          <div class="text-right">
            <MButton type="submit">
              {{ t('restore') }}
            </MButton>
          </div>
        </template>
      </FlotoForm>
    </template>
  </MPopover>
</template>

<script setup>
import { ref } from 'vue'
import FolderPicker from './folder-picker.vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'RestoreBtn' })

const emit = defineEmits(['confirm'])

const mPopoverRef = ref(null)
const folderId = ref()
const { t } = useI18n()

const handleFormSubmit = () => {
  emit('confirm', folderId.value)
  if (mPopoverRef.value && typeof mPopoverRef.value.hide === 'function') {
    mPopoverRef.value.hide()
  }
}

const onOpenChange = (visible) => {
  if (!visible) {
    folderId.value = undefined
  }
}
</script>
