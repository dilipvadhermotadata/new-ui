<template>
  <MModal
    :open="props.modelValue"
    :width="600"
    overlay-class-name="avatar-selection-modal"
    :mask-closable="true"
    @hide="handleClose"
    @cancel="handleClose"
  >
    <template #title>
      {{ t('select_avatar') }}
    </template>

    <div class="avatar-selection-content">
      <div class="avatar-grid">
        <div
          v-for="avatar in predefinedAvatars"
          :key="avatar.id"
          class="avatar-item"
          :class="{ 'avatar-item-selected': selectedAvatarId === avatar.id }"
          @click="selectAvatar(avatar)"
        >
          <div class="">
            <img
              loading="lazy"
              v-if="avatar.type === 'image'"
              :src="avatar.previewUrl || avatar.url"
              :alt="avatar.name"
              class="avatar-image"
            />
            <div v-else class="avatar-icon-container">
              <MIcon :name="avatar.icon" size="2x" class="avatar-icon" />
            </div>
          </div>
          <div class="avatar-name">{{ avatar.name }}</div>
        </div>
      </div>
    </div>

    <template #footer>
      <MButton variant="default" class="mx-1" @click="handleClose">
        {{ t('cancel') }}
      </MButton>
      <MButton variant="primary" :disabled="!selectedAvatarId" @click="handleConfirm">
        {{ t('select') }}
      </MButton>
    </template>
  </MModal>
</template>

<script setup>
import { ref, watch, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { getPredefinedRobotAvatars } from '../utils'

defineOptions({
  name: 'AvatarSelectionModal',
})

const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['update:modelValue', 'select'])

const { t } = useI18n()

const predefinedAvatars = computed(() => getPredefinedRobotAvatars())

const selectedAvatarId = ref(null)

// Watch for external changes
watch(
  () => props.modelValue,
  (newVal) => {
    if (!newVal) {
      selectedAvatarId.value = null
    }
  }
)

const selectAvatar = (avatar) => {
  selectedAvatarId.value = avatar.id
}

const handleConfirm = () => {
  if (selectedAvatarId.value) {
    const selectedAvatar = predefinedAvatars.value.find(
      (avatar) => avatar.id === selectedAvatarId.value
    )
    if (selectedAvatar) {
      // File is already available, no conversion needed
      emit('select', {
        id: selectedAvatar.id,
        name: selectedAvatar.name,
        file: selectedAvatar.file || null,
        icon: selectedAvatar.icon || null,
        type: selectedAvatar.type,
      })
      handleClose()
    }
  }
}

const handleClose = () => {
  emit('update:modelValue', false)
  selectedAvatarId.value = null
}
</script>

<style scoped>
.avatar-selection-content {
  padding: 16px 0;
}

.avatar-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
  gap: 16px;
  max-height: 400px;
  overflow-y: auto;
}

.avatar-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 12px;
  border: 2px solid var(--border-color, #d9d9d9);
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s ease;
  background-color: var(--neutral-lighter, #fafafa);
}

.avatar-item:hover {
  border-color: var(--primary-color, #1890ff);
  background-color: var(--primary-lighter, #e6f7ff);
  transform: translateY(-2px);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.avatar-item-selected {
  border-color: var(--primary-color, #1890ff);
  background-color: var(--primary-lighter, #e6f7ff);
  box-shadow: 0 0 0 2px rgba(24, 144, 255, 0.2);
}

.avatar-image-container {
  width: 80px;
  height: 80px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 8px;
  margin-bottom: 8px;
  overflow: hidden;
}

.avatar-image {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.avatar-icon-container {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--primary-color, #1890ff);
}

.avatar-icon {
  width: 48px;
  height: 48px;
}

.avatar-name {
  font-size: 12px;
  text-align: center;
  color: var(--text-color, #000000);
  margin-top: 4px;
  word-break: break-word;
}

.avatar-item-selected .avatar-name {
  color: var(--primary-color, #1890ff);
  font-weight: 500;
}
</style>
