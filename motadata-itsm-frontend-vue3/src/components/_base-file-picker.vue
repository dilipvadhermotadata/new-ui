<template>
  <div
    class="block w-full"
    :class="props.dragDrop ? 'attachment-dragdrop' : ''"
    :style="props.disabled ? { opacity: 0.5 } : {}"
  >
    <MUpload
      :key="renderCount"
      :headers="headers"
      :action="uploadUrl"
      :multiple="allowMultiFileSelect"
      name="file"
      :class="props.disabled && !props.preview ? 'fileListDisabled' : ''"
      :default-file-list="fileList"
      :show-upload-list="false"
      :open-file-dialog-on-click="!props.disabled"
      :style="props.disabled ? { opacity: 0.5 } : {}"
      :accept="acceptComputed"
      :on-reject="handleDropReject"
      v-bind="attrsComputed"
      :before-upload="handleFileUpload"
      :disabled="props.disabled"
      @remove="handleFileRemove"
      @change="handleFileStatusChange"
      @preview="handlePreview"
    >
      <slot v-if="(!props.disabled && !props.onlyList) || props.preview">
        <div v-if="props.dragDrop" class="attachment-dropzone-group">
          <div
            class="attachment-dropzone"
            :class="{ 'attachment-dropzone--active': isDraggingOver }"
            @dragenter="handleDragEnter"
            @dragleave="handleDragLeave"
            @drop="handleDropLeave"
          >
            <MIcon name="upload" size="sm" class="attachment-dropzone__icon" />
            <span class="attachment-dropzone__label text-ellipsis">{{ dropzoneTitle }}</span>
            <span class="attachment-dropzone__browse">{{ t('browse') }}</span>
          </div>
          <div v-if="dropzoneHintText" class="attachment-dropzone__hint">
            {{ dropzoneHintText }}
          </div>
        </div>
        <FlotoAnchorLink
          v-else-if="props.asLink"
          :aria-label="buttonTextComputed"
          class="text-neutral"
          @click="handleButtonClick"
        >
          <MIcon id="paperclip-icon" name="paperclip" class="text-neutral-darker" />
          <span v-if="props.showLabel" class="mx-2">{{ buttonTextComputed }}</span>
        </FlotoAnchorLink>
        <MButton
          v-else
          id="attachment-btn"
          :aria-label="buttonTextValue"
          :variant="props.variant"
          :style="
            !props.ignorePreferenceValidation
              ? {
                  maxWidth: isHovering ? '300px' : '190px',
                  transitionProperty: 'max-width',
                  transitionDuration: '0.3s',
                  transitionTimingFunction: 'cubic-bezier(0.42, 0, 0.58, 1)',
                }
              : {}
          "
          :title="buttonTextComputed"
          :class="[
            '!flex flex-1 items-center text-ellipsis',
            props.variant === 'default' ? 'text-neutral-light' : '',
          ]"
          @click="handleButtonClick"
          @mouseenter="isHovering = true"
          @mouseleave="isHovering = false"
        >
          <MIcon name="upload" />
          <div class="text-ellipsis box">
            <span class="mx-2">
              {{ buttonTextValue }}
            </span>
          </div>
        </MButton>
      </slot>
      <Teleport v-if="currentPreviewAttachment" to="body">
        <div class="image-preview">
          <div class="actions text-right mb-2">
            <MButton
              shape="circle"
              :shadow="false"
              variant="transparent"
              class="mr-2"
              :aria-label="tc('download')"
              @click="downloadAttachment"
            >
              <MIcon name="download" size="lg" class="text-white" />
            </MButton>
            <MButton
              shape="circle"
              variant="transparent"
              :shadow="false"
              @click="currentPreviewAttachment = null"
            >
              <MIcon name="times" size="lg" class="text-white" />
            </MButton>
          </div>
          <div class="img" style="overflow: auto">
            <!-- <AttachmentViewer :attachment="currentPreviewAttachment" /> -->
            <img loading="lazy" :src="currentPreviewAttachment.url" />
          </div>
        </div>
      </Teleport>
    </MUpload>
    <ul v-if="props.localOnly && props.showUploadList" class="local-file-list">
      <li v-for="(file, index) in localFiles" :key="`${file.name}-${index}`">
        <MIcon name="paperclip" class="text-neutral-light" />
        <span class="local-file-list__name text-ellipsis" :title="file.name">{{ file.name }}</span>
        <span class="local-file-list__size text-neutral-light">{{ bytesToSize(file.size) }}</span>
        <MButton
          v-if="!props.disabled"
          shape="circle"
          variant="transparent"
          :shadow="false"
          :aria-label="t('remove_file')"
          @click="removeLocalFileAt(index)"
        >
          <MIcon name="times" />
        </MButton>
      </li>
    </ul>
    <slot name="after-button" />
    <FileList
      v-if="props.showUploadList && !props.localOnly"
      :file-list="fileList"
      :disabled="props.disabled"
      :uploading-file-list="uploadingFileList"
      @remove="handleFileRemove"
      @remove-uploading="handleRemoveUploading"
    />
    <FlotoConfirmModal
      v-if="deletingFile"
      v-model="confirmDeleteOpen"
      @confirm="handleConfirmDelete"
    >
      <template v-slot:icon>
        <i aria-label="icon: paper-clip" class="anticon anticon-paper-clip text-secondary-red">
          <svg
            viewBox="64 64 896 896"
            data-icon="paper-clip"
            width="2em"
            height="2em"
            fill="currentColor"
            aria-hidden="true"
            focusable="false"
            class=""
          >
            <path
              d="M779.3 196.6c-94.2-94.2-247.6-94.2-341.7 0l-261 260.8c-1.7 1.7-2.6 4-2.6 6.4s.9 4.7 2.6 6.4l36.9 36.9a9 9 0 0 0 12.7 0l261-260.8c32.4-32.4 75.5-50.2 121.3-50.2s88.9 17.8 121.2 50.2c32.4 32.4 50.2 75.5 50.2 121.2 0 45.8-17.8 88.8-50.2 121.2l-266 265.9-43.1 43.1c-40.3 40.3-105.8 40.3-146.1 0-19.5-19.5-30.2-45.4-30.2-73s10.7-53.5 30.2-73l263.9-263.8c6.7-6.6 15.5-10.3 24.9-10.3h.1c9.4 0 18.1 3.7 24.7 10.3 6.7 6.7 10.3 15.5 10.3 24.9 0 9.3-3.7 18.1-10.3 24.7L372.4 653c-1.7 1.7-2.6 4-2.6 6.4s.9 4.7 2.6 6.4l36.9 36.9a9 9 0 0 0 12.7 0l215.6-215.6c19.9-19.9 30.8-46.3 30.8-74.4s-11-54.6-30.8-74.4c-41.1-41.1-107.9-41-149 0L463 364 224.8 602.1A172.22 172.22 0 0 0 174 724.8c0 46.3 18.1 89.8 50.8 122.5 33.9 33.8 78.3 50.7 122.7 50.7 44.4 0 88.8-16.9 122.6-50.7l309.2-309C824.8 492.7 850 432 850 367.5c.1-64.6-25.1-125.3-70.7-170.9z"
            ></path>
          </svg>
        </i>
      </template>
      <template v-slot:message>
        <div class="flex-wrap min-w-0 min-h-0">
          {{ t('confirm_remove_item', { item: deletingFile?.realName }) }}
        </div>
      </template>
    </FlotoConfirmModal>
  </div>
</template>

<script setup>
import { ref, computed, watch, useAttrs, nextTick } from 'vue'
import Pick from 'lodash/pick'
import UniqBy from 'lodash/uniqBy'
import { transformAttachment } from '@data/attachment'
import { useAuthComputed } from '@state/auth/helpers'
import { usePreferenceComputed } from '@state/preference/helpers'
import { isLoggedIn } from '@utils/auth'
import { bytesToSize } from '@/filters/bytes'
import { useI18n } from '@/composables/useI18n'
import { useNotifications } from '@/composables/useNotifications'
import FileList from './file-list.vue'
// import AttachmentViewer from './attachment-viewer.vue'

defineOptions({
  name: 'FlotoAttachment',
  inheritAttrs: false,
})

// Props
const props = defineProps({
  onlyList: { type: Boolean, default: false },
  usePublicApi: { type: Boolean, default: false },
  maxFiles: { type: Number, default: undefined },
  progressList: {
    type: Array,
    default() {
      return []
    },
  },
  allowedExtensions: {
    type: Array,
    default: undefined,
  },
  onlyFileWithoutExtension: { type: Boolean, default: false },
  asLink: {
    type: Boolean,
    default: false,
  },
  modelValue: {
    type: [Array],
    default: () => [],
  },
  multiple: {
    type: Boolean,
    default: true,
  },
  showUploadList: {
    type: Boolean,
    default: true,
  },
  buttonText: {
    type: String,
    required: false,
    default: undefined,
  },
  disabled: {
    type: Boolean,
    default: false,
  },
  preview: {
    type: Boolean,
    default: false,
  },
  uploadApi: {
    type: [String, Function],
    default: undefined,
  },
  // Receives the attachment, returns a tokenless base path used to override
  // the default /download/file/ endpoints (e.g. public branding assets).
  downloadUrl: {
    type: Function,
    default: undefined,
  },
  ignorePreferenceValidation: {
    type: Boolean,
    default: false,
  },
  disableFileList: { type: Boolean, default: false },
  showLabel: {
    type: Boolean,
    default: true,
  },
  variant: {
    type: String,
    default: 'neutral',
  },
  centered: {
    type: Boolean,
    default: false,
  },
  // Renders a drop area instead of the attach button. Dropping is handled by the underlying
  // upload control; this only owns the panel markup and the drag-over highlight.
  dragDrop: {
    type: Boolean,
    default: false,
  },
  // Selects files without uploading them: `modelValue` carries raw `File` objects so the
  // caller can post them itself (e.g. as multipart on its own endpoint). All extension,
  // size and mime validations still run before a file is accepted.
  localOnly: {
    type: Boolean,
    default: false,
  },
  // Overrides the auto-generated "allowed types · max size" line under the drop area.
  dropzoneHint: {
    type: String,
    default: undefined,
  },
})

// Emits
const emit = defineEmits([
  'change',
  'update:modelValue',
  'file-list-updated',
  'upload-done',
  'upload-error',
  'upload-start',
])

// Composables
const { t, tc } = useI18n()
const { errorNotification } = useNotifications()
const attrs = useAttrs()
const authComputed = useAuthComputed()
const preferenceComputed = usePreferenceComputed()

// Constants
const supportedExtensionToPreview = ['jpeg', 'jpg', 'png', 'gif']

// Reactive state
const currentPreviewAttachment = ref(null)
const renderCount = ref(1)
const alreadyNotifyError = ref(false)
const isHovering = ref(false)
const isDraggingOver = ref(false)
const uploadingFileList = ref([])
const deletingFile = ref(null)
// Authoritative list in `localOnly` mode: `beforeUpload` fires once per file of a multi-select
// batch, so reading back `props.modelValue` between calls would lose all but the last file.
const localFiles = ref([])

// Control confirm modal visibility via v-model synced with deletingFile
const confirmDeleteOpen = computed({
  get: () => Boolean(deletingFile.value),
  set: (val) => {
    if (!val) deletingFile.value = null
  },
})

// Computed properties
const progressListComputed = computed(() => {
  if (props.progressList.length) {
    return props.progressList
  }
  return fileList.value
})

const allowedMaxFiles = computed(() => {
  if (props.ignorePreferenceValidation) {
    return props.maxFiles || 1
  }
  // by default set hardcoded 1000
  return 1000
})

const allowMultiFileSelect = computed(() => {
  if (props.localOnly) {
    return props.multiple && props.maxFiles !== 1
  }
  return !props.ignorePreferenceValidation && allowedMaxFiles.value > 1
})

const acceptComputed = computed(() => {
  if (!(props.allowedExtensions || []).length) {
    return undefined
  }
  return props.allowedExtensions.map((ext) => `.${String(ext).replace(/^\./, '')}`).join(',')
})

const dropzoneTitle = computed(() => {
  if (props.buttonText) {
    return props.buttonText
  }
  return allowMultiFileSelect.value ? t('choose_files_or_drop_here') : t('choose_file_or_drop_here')
})

const dropzoneHintText = computed(() => {
  if (props.dropzoneHint !== undefined) {
    return props.dropzoneHint
  }
  const parts = []
  if (acceptComputed.value) {
    parts.push(acceptComputed.value.split(',').join(' '))
  }
  if (!props.ignorePreferenceValidation) {
    parts.push(`${tc('max_file_size')} : ${preferenceComputed.maxAllowedFileSize.value} MB`)
  }
  return parts.join(' · ')
})

const fileList = computed(() => {
  if (props.localOnly) {
    return []
  }
  if ((props.modelValue || []).length) {
    return props.modelValue.map((a) => {
      const transformed = transformAttachment(
        a,
        Boolean(authComputed.accessToken.value),
        authComputed.isPortalLogin.value && !authComputed.publicAccessToken.value
      )
      if (props.downloadUrl) {
        const base = props.downloadUrl(a)
        transformed.downloadApi = `/${base}`
        transformed.previewApi = `/${base}?isViewOnly=true`
        transformed.url = `/api/${base}?mid=`
        transformed.previewUrl = `/api/${base}?isViewOnly=true&mid=`
      }
      if (authComputed.accessToken.value) {
        transformed.url += authComputed.accessToken.value
        transformed.previewUrl += authComputed.accessToken.value
      } else if (authComputed.publicAccessToken.value) {
        transformed.url += authComputed.publicAccessToken.value
        transformed.previewUrl += authComputed.publicAccessToken.value
      }
      return transformed
    })
  }
  return []
})

const headers = computed(() => {
  if (!authComputed.loggedIn.value && authComputed.publicAccessToken.value) {
    return { Authorization: 'Bearer ' + authComputed.publicAccessToken.value }
  }
  if (authComputed.accessToken.value) {
    return { Authorization: 'Bearer ' + authComputed.accessToken.value }
  }
  return {}
})

const uploadUrl = computed(() => {
  if (props.uploadApi) {
    return props.uploadApi
  }
  if (props.usePublicApi) {
    return '/api/public/upload/file'
  }
  const prefix = authComputed.isPortalLogin.value ? '/api/cportal' : '/api'
  if (authComputed.accessToken.value) {
    return `${prefix}/upload/file?validate=${!props.ignorePreferenceValidation}`
  }
  if (isLoggedIn()) {
    return `${prefix}/upload/file`
  }
  return '/api/public/upload/file'
})

const attrsComputed = computed(() => {
  const attrsValue = { ...attrs }
  if (props.onlyList) {
    attrsValue.fileList = progressListComputed.value
  }
  return attrsValue
})

const buttonTextComputed = computed(() => {
  return props.buttonText || tc('attach_file', 2)
})

const buttonTextValue = computed(() => {
  if (isHovering.value && !props.ignorePreferenceValidation) {
    return `${tc('max_file_size')} : ${preferenceComputed.maxAllowedFileSize.value}`
  }
  return buttonTextComputed.value
})

// Watchers
watch(
  () => props.modelValue,
  (newValue, oldValue) => {
    if (newValue !== oldValue && props.onlyList) {
      renderCount.value = renderCount.value + 1
    }
  }
)

watch(
  () => props.modelValue,
  (newValue) => {
    // Only picks up resets/seeds coming from the parent — our own emits pass back the very
    // array instance already held here, so this is a no-op for them.
    if (props.localOnly && newValue !== localFiles.value) {
      localFiles.value = newValue || []
    }
  },
  { immediate: true }
)

// Methods
const handleButtonClick = () => {
  alreadyNotifyError.value = false
}

const handleDragEnter = () => {
  if (!props.disabled) {
    isDraggingOver.value = true
  }
}

const handleDragLeave = (event) => {
  if (!event.currentTarget.contains(event.relatedTarget)) {
    isDraggingOver.value = false
  }
}

const handleDropLeave = () => {
  isDraggingOver.value = false
}

// The upload control filters dropped files against `accept` and discards the rest silently —
// unlike the browse path, which reports them from handleFileUpload. Without this a wrong-type
// drop looks like nothing happened at all.
const handleDropReject = (rejectedFiles) => {
  if (!(rejectedFiles || []).length || !acceptComputed.value) {
    return
  }
  errorNotification({
    duration: 5,
    message: t('unsupported_file_type'),
    description: t('only_supported_file_type', {
      fileTypes: acceptComputed.value.split(',').join(', '),
    }),
  })
}

const emitLocalFiles = (files) => {
  localFiles.value = files
  emit('change', files)
  emit('update:modelValue', files)
}

const addLocalFile = (file) => {
  const next = allowMultiFileSelect.value ? [...localFiles.value, file] : [file]
  emitLocalFiles(props.maxFiles ? next.slice(-props.maxFiles) : next)
}

const removeLocalFileAt = (index) => {
  emitLocalFiles(localFiles.value.filter((_, fileIndex) => fileIndex !== index))
}

const downloadAttachment = () => {
  window.open(currentPreviewAttachment.value.url, '__blank')
}

const handlePreview = (file) => {
  const ext = file.name.split('.').pop()
  if (props.disableFileList) {
    return
  }
  if (supportedExtensionToPreview.indexOf(ext) >= 0) {
    currentPreviewAttachment.value = file
  } else {
    window.open(file.previewUrl, '__blank')
  }
}

const handleFileStatusChange = ({ file, fileList }) => {
  // `beforeUpload` already owns the model in localOnly mode and no request is ever made,
  // so there is no upload status to reconcile here.
  if (props.localOnly) {
    return
  }
  emit(
    'file-list-updated',
    fileList.filter((f) => f.status !== 'removed')
  )
  if (file.status === 'error') {
    const uIndex = uploadingFileList.value.map((i) => i.name).indexOf((f) => f.name === file.name)
    uploadingFileList.value = UniqBy(
      [
        ...uploadingFileList.value.slice(0, uIndex),
        {
          name: file.name,
          error: true,
          errorMessage: file.response.userMessage,
        },
        ...uploadingFileList.value.slice(uIndex + 1),
      ],
      'name'
    )
    emit('upload-done')
    emit('upload-error', file.response.userMessage)
    return
  }
  if (file.response && file.status === 'done') {
    fileList.forEach((f) => {
      if (f.response) {
        if (authComputed.accessToken.value) {
          f.url =
            transformAttachment(
              f.response,
              Boolean(authComputed.accessToken.value),
              authComputed.isPortalLogin.value
            ).url + authComputed.accessToken.value
          f.previewUrl =
            transformAttachment(
              f.response,
              Boolean(authComputed.accessToken.value),
              authComputed.isPortalLogin.value
            ).previewUrl + authComputed.accessToken.value
        } else {
          f.url = transformAttachment(
            f.response,
            Boolean(authComputed.accessToken.value),
            authComputed.isPortalLogin.value
          ).url
          f.previewUrl = transformAttachment(
            f.response,
            Boolean(authComputed.accessToken.value),
            authComputed.isPortalLogin.value
          ).previewUrl
        }
      }
    })
    setTimeout(() => {
      let validfileList = [
        ...(props.modelValue || []),
        Pick(file.response, ['realName', 'refFileName', 'id', 'size']),
      ]
      let shouldRerender = false
      if (
        (!props.ignorePreferenceValidation || props.maxFiles) &&
        allowedMaxFiles.value &&
        fileList.length > allowedMaxFiles.value
      ) {
        validfileList = validfileList.reverse().slice(0, allowedMaxFiles.value)
        // emit file-list-updated with valid file list
        const fileLists = fileList.filter(
          (f) =>
            f.status !== 'removed' &&
            (validfileList || [])
              .map((v) => v.refFileName)
              .indexOf((f.response || {}).refFileName) >= 0
        )
        emit('file-list-updated', fileLists)
        // max multi file upload validation
        if (!alreadyNotifyError.value && !props.maxFiles) {
          errorNotification({
            duration: 5,
            message: t('max_attachment_count_violation'),
            description: t('max_attachment_count_violation_discription', {
              count: allowedMaxFiles.value,
            }),
          })
          alreadyNotifyError.value = true
        }
        shouldRerender = true
      }
      emit('change', validfileList)
      emit('update:modelValue', validfileList)
      emit('upload-done')
      const uploadedFileNames = validfileList.map((i) => i.realName)
      uploadingFileList.value = uploadingFileList.value.filter(
        (f) => uploadedFileNames.indexOf(f.name) === -1
      )
      if (shouldRerender) {
        nextTick(() => renderCount.value++)
      }
    }, 450)
  }
}

const handleFileRemove = (file) => {
  deletingFile.value = file
}

const handleRemoveFileConfirm = (file) => {
  let newList
  const refFileName = file.refFileName || (file.response || {}).refFileName
  if (!refFileName) {
    return
  }
  newList = (props.modelValue || []).filter((f) => f.refFileName !== refFileName)
  emit('change', newList)
  emit('update:modelValue', newList)
  if (props.onlyList) {
    const updatedFileList = progressListComputed.value.filter((f) => {
      if (f.response && f.response.refFileName === refFileName) {
        return false
      }
      return true
    })
    emit('file-list-updated', updatedFileList)
  }
  return true
}

const handleConfirmDelete = () => {
  if (deletingFile.value) {
    handleRemoveFileConfirm(deletingFile.value)
    deletingFile.value = null
  }
}

const handleFileUpload = (file, fileList) => {
  const maxFileSize = preferenceComputed.maxAllowedFileSize.value * 1024 * 1024
  let isValidFile = true
  let isValidFileType = true
  let ext = file.name.split('.').pop()
  const mimeType = file.type
  ext = ext === file.name ? '' : ext
  if (!props.ignorePreferenceValidation && file.size > maxFileSize) {
    // max file size validation
    errorNotification({
      duration: 5,
      message: t('unsupported_file_size'),
      description: t('only_supported_file_size', {
        fileSize: `${preferenceComputed.maxAllowedFileSize.value} MB`,
      }),
    })
    isValidFile = false
  }
  if (props.onlyFileWithoutExtension) {
    if (!ext) {
      isValidFileType = true
    } else if (ext) {
      isValidFileType = false
      errorNotification({
        duration: 5,
        message: t('unsupported_file_type'),
        description: t('only_file_without_extension'),
      })
    }
  } else if (
    props.allowedExtensions &&
    (props.allowedExtensions.length === 0 ||
      props.allowedExtensions.indexOf(ext.toLowerCase()) === -1)
  ) {
    errorNotification({
      duration: 5,
      message: t('unsupported_file_type'),
      ...(props.allowedExtensions.length === 0
        ? {
            description: '',
          }
        : props.allowedExtensions.length === 1
          ? {
              description: t('only_supported_file_type', {
                fileTypes: props.allowedExtensions,
              }),
            }
          : {
              description: t('only_supported_multiple_file_types', {
                fileTypes: props.allowedExtensions.join(', '),
              }),
            }),
    })
    isValidFileType = false
  }

  const blockFileAttachmentExt = preferenceComputed.fileExtensionsNames.value
  const extensionMode = preferenceComputed.fileExtensionMode.value
  const blockMimeType = preferenceComputed.mimeTypeNames.value
  const mimeTypeMode = preferenceComputed.mimeTypeAccessMode.value
  if (!props.ignorePreferenceValidation && blockFileAttachmentExt) {
    const isBlockedExtension = blockFileAttachmentExt.indexOf(ext.toLowerCase()) >= 0

    if (extensionMode === 'block' && isBlockedExtension) {
      errorNotification({
        duration: 5,
        message: t('unsupported_file_type'),
        description: t('blocked_file_attachments', {
          blockedExtension: blockFileAttachmentExt.join(', '),
        }),
      })
      isValidFileType = false
    } else if (extensionMode === 'allow' && !isBlockedExtension) {
      errorNotification({
        duration: 5,
        message: t('unsupported_file_type'),
        description: t('only_supported_file_type', {
          fileTypes: blockFileAttachmentExt.join(', '),
        }),
      })
      isValidFileType = false
    }
  }

  if (!props.ignorePreferenceValidation && blockMimeType) {
    const isBlockedMimeType = blockMimeType.indexOf(mimeType.toLowerCase()) >= 0
    if (mimeTypeMode === 'block' && isBlockedMimeType) {
      setTimeout(() => {
        errorNotification({
          duration: 5,
          message: t('unsupported_mime_type'),
          description: t('blocked_mime_type', {
            blockedMimeType: blockMimeType.join(', '),
          }),
        })
      }, 100)
      isValidFileType = false
    } else if (mimeTypeMode === 'allow' && !isBlockedMimeType) {
      setTimeout(() => {
        errorNotification({
          duration: 5,
          message: t('unsupported_mime_type'),
          description: t('only_supported_mime_type', {
            fileTypes: blockMimeType.join(', '),
          }),
        })
      }, 100)
      isValidFileType = false
    }
  }

  if (!isValidFile) {
    return Promise.reject(new Error(t('unsupported_file_size')))
  }
  if (!isValidFileType) {
    return Promise.reject(new Error(t('unsupported_file_type')))
  }
  // `false` keeps the file client-side: the upload control skips the request entirely.
  if (props.localOnly) {
    addLocalFile(file)
    return false
  }
  emit('upload-start')
  uploadingFileList.value = UniqBy([...uploadingFileList.value, { name: file.name, error: false }])
  return true
}

const handleRemoveUploading = (file) => {
  uploadingFileList.value = uploadingFileList.value.filter((f) => f.name !== file.name)
}
</script>

<style scoped>
.fileListDisabled {
  .anticon:not(:first-child) {
    display: none;
  }
}

/* The upload control wraps the slot in an inline-block span — stretch it so the drop area
   spans the full field width. */
.attachment-dragdrop :deep(.ant-upload) {
  display: block;
  width: 100%;
}

.attachment-dropzone {
  display: flex;
  gap: 0.5rem;
  align-items: center;
  padding: 0.375rem 0.625rem;
  cursor: pointer;
  background: var(--page-background-color);
  border: 1px dashed var(--border-color);
  border-radius: 6px;
  transition:
    border-color 0.2s ease,
    background-color 0.2s ease;
}

.attachment-dropzone:hover,
.attachment-dropzone--active {
  background: color-mix(in srgb, var(--primary) 6%, transparent);
  border-color: var(--primary);
}

.attachment-dropzone__icon {
  flex-shrink: 0;
  color: var(--neutral-light);
}

.attachment-dropzone__label {
  flex: 1;
  min-width: 0;
  color: var(--neutral-light);
}

/* Reads as a neutral (default) button, themed grey — not a bold link. */
.attachment-dropzone__browse {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  padding: 0.25rem 0.75rem;
  font-size: var(--text-sm);
  font-weight: 500;
  color: var(--page-text-color);
  background: var(--neutral-lightest);
  border: 1px solid var(--border-color);
  border-radius: 6px;
  transition: background-color 0.2s ease;
}

.attachment-dropzone:hover .attachment-dropzone__browse {
  background: var(--neutral-lighter);
}

.attachment-dropzone__hint {
  margin-top: 0.25rem;
  font-size: var(--text-xs);
  color: var(--neutral-light);
}

.local-file-list {
  padding: 0;
  margin: 0.5rem 0 0;
  list-style: none;
}

.local-file-list li {
  display: flex;
  gap: 0.5rem;
  align-items: center;
  min-width: 0;
  padding: 0.25rem 0.5rem;
  border: 1px solid var(--border-color);
  border-radius: 6px;
}

.local-file-list li + li {
  margin-top: 0.25rem;
}

.local-file-list__name {
  flex: 1;
  min-width: 0;
}

.local-file-list__size {
  font-size: var(--text-xs);
  white-space: nowrap;
}

.image-preview {
  position: fixed;
  top: 0;
  right: 0;
  bottom: 0;
  left: 0;
  z-index: 9999;
  display: flex;
  flex-direction: column;
  padding: 0.5rem;
  background: rgba(0, 0, 0, 0.85);

  .img {
    flex: 1;
    height: 100%;
    text-align: center;
  }

  img {
    max-width: 100%;
    max-height: 100%;
  }
}
</style>
