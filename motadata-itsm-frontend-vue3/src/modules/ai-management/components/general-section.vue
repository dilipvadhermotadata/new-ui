<template>
  <div class="mb-6">
    <h6 class="mb-0 text-primary">{{ t('basic_information') }}</h6>
    <p class="text-sm text-neutral-light mb-4">
      {{ isTeam ? t('basic_information_subtitle_team') : t('basic_information_subtitle') }}
    </p>

    <MRow :gutter="16">
      <MCol :size="6">
        <FlotoFormItem
          v-if="isTeam"
          id="team-name-input"
          v-model="formData.name"
          :label="t('team_name')"
          :placeholder="t('enter_team_name')"
          rules="required|short_text"
          :disabled="disabled"
        />
        <FlotoFormItem
          v-else
          id="agent-name-input"
          v-model="formData.name"
          :label="t('agent_name')"
          :placeholder="t('enter_agent_name')"
          rules="required|short_text"
          :disabled="disabled"
        />
      </MCol>
      <MCol :size="6">
        <div class="mb-4">
          <label class="block text-sm mb-2">{{
            isTeam ? t('team_avatar') : t('agent_avatar')
          }}</label>
          <div class="flex items-center mb-2">
            <div
              v-if="avatarPreviewUrl && !isUploading"
              class="bg-neutral-lightest w-8 h-8 rounded mr-2 flex items-center justify-center"
            >
              <img
                loading="lazy"
                :src="avatarPreviewUrl"
                alt="Agent Avatar"
                class="w-full h-full rounded p-0 object-cover"
              />
            </div>
            <div
              v-else
              class="w-8 h-8 rounded border border-[var(--border-color)] bg-neutral-lighter mr-2 flex items-center justify-center relative"
            >
              <MIcon
                v-if="isUploading"
                name="spinner-third"
                class="fa-spin text-primary"
                size="md"
              />
            </div>
            <div v-if="!disabled" class="flex gap-2 items-center">
              <FlotoAttachment
                :model-value="avatarAttachments"
                :multiple="false"
                :ignore-preference-validation="true"
                :max-files="1"
                :allowed-extensions="['png', 'jpeg', 'jpg']"
                :show-upload-list="false"
                :button-text="t('upload')"
                variant="default"
                @update:model-value="handleAvatarChange"
                @file-list-updated="handleAvatarFileListUpdate"
                @upload-start="isUploading = true"
                @upload-done="isUploading = false"
                @upload-error="isUploading = false"
              />
              <MButton
                variant="default"
                @click="showAvatarModal = true"
                class="!flex items-center text-neutral-light"
              >
                <MIcon name="image" size="lg" />
                {{ t('choose') }}
              </MButton>
            </div>
          </div>
          <p class="text-neutral-light mt-1">
            {{ t('avatar_description') }}
          </p>
        </div>
      </MCol>
    </MRow>

    <!-- Description -->
    <MRow :gutter="0">
      <MCol :size="12">
        <FlotoFormItem
          id="agent-description-input"
          v-model="formData.description"
          :label="t('description')"
          type="textarea"
          :rows="3"
          :placeholder="t('description_agent')"
          :disabled="disabled"
        />
      </MCol>
    </MRow>
  </div>

  <!-- Configuration & Access Section -->
  <div>
    <h6 class="mb-0 text-primary">
      {{ isTeam ? t('access') : t('configuration_and_access') }}
    </h6>
    <p class="text-sm text-neutral-light mb-4">
      {{
        isTeam
          ? t('model_settings_and_user_permissions_team')
          : t('configuration_and_access_subtitle')
      }}
    </p>

    <!-- Agent Access Level -->
    <MRow :gutter="0">
      <MCol :size="12">
        <FlotoFormItem
          id="agent-access-level"
          v-model="formData.accessLevel"
          :label="isTeam ? t('team_access_level') : t('agent_access_level')"
          rules="required"
          :disabled="disabled"
        >
          <MRadioGroup
            v-model="formData.accessLevel"
            :options="accessLevelOptions"
            as-button
            :disabled="disabled"
          />
        </FlotoFormItem>
      </MCol>
    </MRow>

    <MRow v-if="formData.accessLevel === 'restricted'" :gutter="16">
      <MCol :size="6">
        <FlotoFormItem
          id="user-group-access-level"
          :label="t('user_group_access_level')"
          ref="userGroupFieldRef"
          :rules="restrictedAccessRule"
          :model-value="formData.groupIds"
          :disabled="disabled"
        >
          <FlotoUserGroupPicker
            v-model="formData.groupIds"
            as-input
            multiple
            :placeholder="t('select_user_groups')"
            searchable
            :disabled="disabled"
          />
        </FlotoFormItem>
      </MCol>
      <MCol :size="6">
        <FlotoFormItem
          id="user-access-level"
          :label="t('user_access_level')"
          ref="userFieldRef"
          :rules="restrictedAccessRule"
          :model-value="formData.userIds"
          :disabled="disabled"
        >
          <FlotoRequesterPicker
            v-model="formData.userIds"
            as-input
            multiple
            :placeholder="t('select_users')"
            advanced-searchable
            :disabled="disabled"
          />
        </FlotoFormItem>
      </MCol>
    </MRow>
  </div>

  <!-- Avatar Selection Modal -->
  <AvatarSelectionModal v-model="showAvatarModal" @select="handleAvatarSelect" />
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import AvatarSelectionModal from './avatar-selection-modal.vue'
import { useRoute } from 'vue-router'
import configs from '../config'
import { uploadAvatarFileApi, buildSecureImageUrl } from '../ai-management-api'
import { usePreferenceComputed } from '@/state/preference'
import { useI18n } from '@/composables/useI18n'
import { getRandomRobotAvatar } from '../utils'
import { useUserGroupMethods } from '@/state/user-group/helpers'

const { maxAllowedFileSize } = usePreferenceComputed()
const route = useRoute()
const userGroupMethods = useUserGroupMethods()

const props = defineProps({
  modelValue: {
    type: Object,
    default: () => ({}),
  },
  componentProps: {
    type: String,
    default: 'agent',
  },
  disabled: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['update:modelValue'])

const { t } = useI18n()

const formData = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value),
})

const isTeam = computed(() => props.componentProps === 'team')
const isEditMode = computed(() => Boolean(route.params?.id))

// Avatar handling with FlotoAttachment
const avatarFileList = ref([])
const showAvatarModal = ref(false)
const isUploading = ref(false)

const avatarAttachments = computed(() => {
  if (formData.value.iconAttachment) {
    return [formData.value.iconAttachment]
  }

  if (formData.value.avatar && typeof formData.value.avatar === 'object') {
    return [formData.value.avatar]
  }

  return []
})

const getAttachmentPreviewUrl = (attachment) => {
  if (attachment?.refFileName) {
    return buildSecureImageUrl(attachment?.refFileName)
  }

  if (attachment?.response?.previewUrl) {
    return attachment?.response?.previewUrl
  }

  if (attachment?.response?.refFileName) {
    return buildSecureImageUrl(attachment?.response?.refFileName)
  }

  return null
}

const getUploadPreviewUrl = (file) => {
  if (!file) {
    return null
  }

  return (
    file?.preview ||
    file?.previewUrl ||
    file?.thumbUrl ||
    file?.url ||
    file?.response?.previewUrl ||
    (file?.response?.refFileName ? buildSecureImageUrl(file?.response?.refFileName) : null)
  )
}

const avatarPreviewUrl = computed(() => {
  if (avatarFileList.value?.length > 0) {
    const latestFile = avatarFileList.value[avatarFileList.value.length - 1]
    const preview = getUploadPreviewUrl(latestFile)
    if (preview) {
      return preview
    }
  }

  if (avatarAttachments.value.length > 0) {
    const preview = getAttachmentPreviewUrl(avatarAttachments.value[0])
    if (preview) {
      return preview
    }
  }

  return getAttachmentPreviewUrl(formData.value.avatar)
})

const initializeDefaults = () => {
  if (!formData.value.tags) {
    formData.value.tags = []
  }
  const hasAccessLevel =
    formData.value.accessLevel !== undefined && formData.value.accessLevel !== null
  if (!hasAccessLevel && !isEditMode.value) {
    formData.value.accessLevel = 'public'
  }
  if (!formData.value.groupIds) {
    formData.value.groupIds = []
  }
  if (!formData.value.userIds) {
    formData.value.userIds = []
  }
  if (formData.value.iconAttachment === undefined) {
    formData.value.iconAttachment = null
  }
}

// Access Level Options
const accessLevelOptions = computed(() => [
  { label: t('public'), value: 'public' },
  { label: t('private'), value: 'private' },
  { label: t('restricted'), value: 'restricted' },
])

const userGroupFieldRef = ref(null)
const userFieldRef = ref(null)

const hasRestrictedAccessTargets = () => {
  const hasGroups = Array.isArray(formData.value.groupIds) && formData.value.groupIds.length > 0
  const hasUsers = Array.isArray(formData.value.userIds) && formData.value.userIds.length > 0

  return hasGroups || hasUsers
}

const restrictedAccessRule = (value) => {
  if (formData.value.accessLevel !== 'restricted') {
    return true
  }

  if (hasRestrictedAccessTargets()) {
    return true
  }

  if (Array.isArray(value) && value.length > 0) {
    return true
  }

  return `${t('user_group_access_level')} / ${t('user_access_level')} ${t('required')}`
}

const validateRestrictedAccessFields = () => {
  userGroupFieldRef.value?.validate?.()
  userFieldRef.value?.validate?.()
}

watch(
  () => formData.value.accessLevel,
  () => {
    validateRestrictedAccessFields()
  }
)

watch(
  () => [formData.value.groupIds, formData.value.userIds],
  () => {
    validateRestrictedAccessFields()
  },
  { deep: true }
)

// Avatar Upload Handler
const handleAvatarChange = (attachments) => {
  const normalizedAttachments = Array.isArray(attachments) ? attachments : []
  const latestAttachment = normalizedAttachments[0] || null

  formData.value = {
    ...formData.value,
    iconAttachment: latestAttachment,
  }

  avatarFileList.value = normalizedAttachments
}

const handleAvatarFileListUpdate = (fileList) => {
  if (!Array.isArray(fileList) || fileList.length === 0) {
    avatarFileList.value = []
    return
  }

  avatarFileList.value = fileList
}

const handleAvatarSelect = async (avatar) => {
  try {
    if (avatar.file) {
      isUploading.value = true
      const moduleName = configs.name || 'ai-agent'
      const attachment = await uploadAvatarFileApi(avatar.file)

      formData.value = {
        ...formData.value,
        iconAttachment: attachment,
      }
    }
  } catch (error) {
    console.error('Error handling avatar selection:', error)
    if (avatar.icon) {
      formData.value = {
        ...formData.value,
        avatar: `icon:${avatar.icon}`,
        iconAttachment: null,
      }
      avatarFileList.value = []
    }
  } finally {
    isUploading.value = false
  }
}

const handleRandomAvatar = async () => {
  try {
    const randomAvatar = getRandomRobotAvatar()
    if (randomAvatar) {
      await handleAvatarSelect(randomAvatar)
    }
  } catch (error) {
    console.error('Error generating random avatar:', error)
  }
}

onMounted(async () => {
  // Initialize user groups data for the picker
  await userGroupMethods.initUserGroups()

  initializeDefaults()
  if (!isEditMode.value && !formData.value.iconAttachment && !formData.value.avatar) {
    handleRandomAvatar()
  }
})
</script>
