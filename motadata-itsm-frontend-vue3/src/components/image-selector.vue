<template>
  <div class="flex flex-col">
    <div
      class="flex items-center justify-center"
      :class="bordered ? 'bordered-image rounded py-4 ' : ''"
    >
      <div
        ref="containerRef"
        class="profile-picture-container"
        :class="{ circle: circle }"
        :style="{ width: size + 'px', height: size + 'px' }"
        @mousedown="displayImage ? startDrag($event) : handleSelectFile()"
        @touchstart="displayImage ? startDrag($event) : handleSelectFile()"
        @wheel.prevent.stop="handleWheel"
      >
        <img
          loading="lazy"
          v-if="displayImage"
          ref="imageRef"
          :src="displayImage"
          class="profile-picture-image"
          :style="imageStyle"
          draggable="false"
        />
        <span v-else class="placeholder-text">
          {{ t('select_image') }}
        </span>
      </div>
    </div>
    <div class="my-2 flex justify-center items-center">
      <FlotoAnchorLink class="mr-2" @click="handleSelectFile">
        {{ t('change') }}
      </FlotoAnchorLink>
      <span class="text-neutral-light"> | </span>
      <FlotoAnchorLink class="text-secondary-red mx-2" @click="handleRemoveProfilePicture">
        {{ t('remove') }}
      </FlotoAnchorLink>
    </div>

    <input
      ref="fileInput"
      type="file"
      accept="image/*"
      style="display: none"
      @change="handleFileSelect"
    />
  </div>
</template>

<script setup>
import { ref, computed, watch, onUnmounted } from 'vue'
import Pick from 'lodash/pick'
import api from '@api'
import { useI18n } from '@composables/useI18n'
import { useNotifications } from '@composables/useNotifications'

defineOptions({ name: 'ImageSelector' })

const props = defineProps({
  modelValue: { type: String, default: undefined },
  size: { type: Number, default: 180 },
  circle: { type: Boolean, default: false },
  bordered: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue', 'remove'])
const { t } = useI18n()
const { errorNotification } = useNotifications()

const isDirty = ref(false)
const filename = ref('')
const currentImage = ref(null)
const scale = ref(1)
const position = ref({ x: 0, y: 0 })
const isDragging = ref(false)
const dragStart = ref({ x: 0, y: 0 })
const fileInput = ref(null)
const containerRef = ref(null)
const imageRef = ref(null)

const MIN_SCALE = 0.2
const MAX_SCALE = 5
const ZOOM_STEP = 0.01

const getClientPos = (e) => ({
  x: e.touches?.[0]?.clientX ?? e.clientX,
  y: e.touches?.[0]?.clientY ?? e.clientY,
})

const resetTransform = () => {
  scale.value = 1
  position.value = { x: 0, y: 0 }
}

const displayImage = computed(() => currentImage.value || props.modelValue)

const imageStyle = computed(() => ({
  transform: `translate(${position.value.x}px, ${position.value.y}px) scale(${scale.value})`,
  cursor: isDragging.value ? 'grabbing' : 'grab',
  transformOrigin: 'center center',
}))

watch(
  () => props.modelValue,
  (v) => {
    if (!isDirty.value) currentImage.value = v
  },
  { immediate: true }
)

// Zoom — toward cursor position
const handleWheel = (event) => {
  if (!displayImage.value || !containerRef.value) return
  const rect = containerRef.value.getBoundingClientRect()
  const cx = event.clientX - rect.left - rect.width / 2
  const cy = event.clientY - rect.top - rect.height / 2
  const oldScale = scale.value
  const newScale = Math.min(
    MAX_SCALE,
    Math.max(MIN_SCALE, oldScale + (event.deltaY > 0 ? -ZOOM_STEP : ZOOM_STEP))
  )
  if (newScale !== oldScale) {
    const f = newScale / oldScale
    position.value = {
      x: cx - f * (cx - position.value.x),
      y: cy - f * (cy - position.value.y),
    }
    scale.value = newScale
    isDirty.value = true
  }
}

// Drag
const onDrag = (event) => {
  if (!isDragging.value) return
  event.preventDefault()
  const { x, y } = getClientPos(event)
  position.value = { x: x - dragStart.value.x, y: y - dragStart.value.y }
  isDirty.value = true
}

const stopDrag = () => {
  isDragging.value = false
  document.removeEventListener('mousemove', onDrag)
  document.removeEventListener('mouseup', stopDrag)
  document.removeEventListener('touchmove', onDrag)
  document.removeEventListener('touchend', stopDrag)
}

const startDrag = (event) => {
  if (!displayImage.value) return
  isDragging.value = true
  const { x, y } = getClientPos(event)
  dragStart.value = { x: x - position.value.x, y: y - position.value.y }
  document.addEventListener('mousemove', onDrag)
  document.addEventListener('mouseup', stopDrag)
  document.addEventListener('touchmove', onDrag)
  document.addEventListener('touchend', stopDrag)
}

onUnmounted(stopDrag)

// File handling
const handleSelectFile = () => fileInput.value?.click()

const handleFileSelect = (event) => {
  const file = event.target.files[0]
  if (!file) return
  if (!['image/jpeg', 'image/jpg', 'image/png', 'image/svg+xml'].includes(file.type)) {
    errorNotification({
      duration: 5,
      message: t('unsupported_file_type'),
      description: t('only_supported_file_type', { fileTypes: 'jpeg, jpg, png, svg' }),
    })
    return
  }
  isDirty.value = true
  filename.value = file.name
  resetTransform()
  if (currentImage.value?.startsWith('blob:')) URL.revokeObjectURL(currentImage.value)
  currentImage.value = URL.createObjectURL(file)
}

const handleRemoveProfilePicture = () => {
  emit('remove')
  if (currentImage.value?.startsWith('blob:')) URL.revokeObjectURL(currentImage.value)
  currentImage.value = null
  resetTransform()
  emit('update:modelValue', '')
  isDirty.value = false
  if (fileInput.value) fileInput.value.value = ''
}

// Canvas blob generation — loads image via fetch to avoid CORS tainting
const loadImage = (src) => {
  const fromUrl = (url) =>
    new Promise((resolve) => {
      const img = new Image()
      img.onload = () => resolve(img)
      img.onerror = () => resolve(null)
      img.src = url
    })

  if (src.startsWith('blob:')) return fromUrl(src)

  return fetch(src, { credentials: 'include' })
    .then((r) => r.blob())
    .then((blob) => {
      const url = URL.createObjectURL(blob)
      return fromUrl(url).then((img) => {
        setTimeout(() => URL.revokeObjectURL(url), 100)
        return img
      })
    })
    .catch(() => null)
}

const generateBlob = async () => {
  const container = containerRef.value
  if (!container || !displayImage.value) return null

  const img = await loadImage(displayImage.value)
  const nw = img?.naturalWidth
  const nh = img?.naturalHeight
  if (!nw || !nh) return null

  const cw = container.offsetWidth
  const ch = container.offsetHeight
  const dpr = 2
  const canvas = document.createElement('canvas')
  canvas.width = cw * dpr
  canvas.height = ch * dpr
  const ctx = canvas.getContext('2d')

  // object-fit: cover dimensions
  const ratio = nw / nh
  const wide = ratio > cw / ch
  const coverW = wide ? ch * ratio : cw
  const coverH = wide ? ch : cw / ratio

  // Inverse CSS transform → source rect in natural image coords
  const cx = cw / 2
  const cy = ch / 2
  const { x: tx, y: ty } = position.value
  const s = scale.value
  const sx = ((cx - (cx + tx) / s - (cw - coverW) / 2) / coverW) * nw
  const sy = ((cy - (cy + ty) / s - (ch - coverH) / 2) / coverH) * nh
  const sw = (cw / s / coverW) * nw
  const sh = (ch / s / coverH) * nh

  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, cw * dpr, ch * dpr)
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'))
}

// Upload
const getFile = async () => {
  if (!isDirty.value) return undefined
  const blob = await generateBlob()
  if (!blob) return undefined

  const formData = new FormData()
  formData.append('file', blob, filename.value || 'profile.png')
  return api
    .post('upload/file', formData, {
      notify: true,
      headers: { 'Content-Type': 'multipart/form-data' },
      transformRequest: [(data) => data],
    })
    .then((data) => Pick(data, ['realName', 'refFileName']))
}

defineExpose({ getFile, handleRemoveProfilePicture, handleSelectFile })
</script>

<style lang="less" scoped>
.profile-picture-container {
  border: 1px solid var(--border-color);
  border-radius: 4px;
  overflow: hidden;
  position: relative;
  user-select: none;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  background: transparent;

  &.circle {
    border-radius: 50%;
  }
}

.profile-picture-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
  position: relative;
  user-select: none;
}

.placeholder-text {
  color: var(--page-text-color);
  font-size: 16px;
  cursor: pointer;
  user-select: none;
}

.bordered-image {
  width: 120px;
  border: 1px dashed var(--neutral-light);
}
</style>
