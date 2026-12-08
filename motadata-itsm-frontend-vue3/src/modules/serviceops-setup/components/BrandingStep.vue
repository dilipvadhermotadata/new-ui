<template>
  <div class="w-full p-12 pb-0">
    <div class="w-full">
      <!-- Header -->
      <div class="mb-8 text-center">
        <h1 class="font-semibold text-neutral-darkest mb-2">
          {{ t('branding') }}
        </h1>
        <p class="text-base text-light m-0">
          {{ t('setup_branding_description') }}
        </p>
      </div>

      <!-- Upload Cards in 3 columns -->
      <MRow class="mb-8 flex item-center justify-center">
        <!-- Company Logo -->
        <MCol :span="8">
          <div class="bg-white border border-neutral-lighter rounded-lg p-5 h-full">
            <h3 class="text-base font-semibold text-neutral-darkest mb-4">
              {{ t('company_logo') }}
            </h3>
            <div
              class="border-2 border-dashed border-neutral-lighter rounded-lg p-8 text-center cursor-pointer hover:border-primary hover:bg-primary-lightest transition-all min-h-[200px] flex items-center justify-center mb-4 relative"
              :class="dragging.light ? 'border-primary bg-primary-lightest' : ''"
              @click="triggerUpload('light')"
              @dragover.prevent="onDragOver('light')"
              @dragleave="onDragLeave('light')"
              @drop.prevent="onDrop($event, 'light')"
            >
              <MButton
                variant="transparent"
                v-if="lightLogo"
                class="!absolute !top-2 !right-2 small-icon-button"
                @click.stop="removeImage('light')"
                aria-label="Remove image"
              >
                <MIcon name="times" />
              </MButton>
              <div v-if="lightLogo" class="w-full">
                <img
                  loading="lazy"
                  :src="lightLogo"
                  alt="Company Logo"
                  class="max-w-full max-h-40 object-contain mx-auto"
                />
              </div>
              <div v-else class="w-full">
                <MIcon name="cloud-upload" size="4x" class="text-primary" />
                <p class="text-sm text-neutral mb-2 m-0">
                  {{ t('drop_your_logo_here') }}
                </p>
                <p class="text-xs text-neutral-light m-0 leading-normal">
                  {{ t('supported_file_formats') }}<br />
                  {{ t('better_resolution') }}
                </p>
              </div>
            </div>
            <input
              ref="lightLogoInput"
              type="file"
              accept="image/png,image/jpeg,image/gif,image/jpg"
              class="hidden"
              @change="handleFileChange($event, 'light')"
            />
            <div class="p-4 rounded text-center">
              <img
                loading="lazy"
                v-if="lightLogo"
                :src="lightLogo"
                alt="Preview"
                class="max-h-16 mx-auto"
              />
              <div v-else class="max-h-16 flex items-center justify-center">
                <MIcon name="image" size="lg" class="text-neutral-light" />
              </div>
              <p class="text-xs text-neutral mt-2 m-0">{{ t('preview') }}</p>
            </div>
          </div>
        </MCol>

        <!-- Company Logo Dark Theme -->
        <MCol :span="8">
          <div class="bg-neutral-darker border border-neutral-dark rounded-lg p-5 h-full">
            <h3 class="text-base font-semibold text-light mb-4">
              {{ t('company_logo_dark_theme') }}
            </h3>
            <div
              class="border-2 border-dashed border-neutral-dark rounded-lg p-8 text-center cursor-pointer hover:inverse-border-color transition-all min-h-[200px] flex items-center justify-center mb-4 relative"
              :class="dragging.dark ? 'inverse-border-color' : ''"
              @click="triggerUpload('dark')"
              @dragover.prevent="onDragOver('dark')"
              @dragleave="onDragLeave('dark')"
              @drop.prevent="onDrop($event, 'dark')"
            >
              <MButton
                variant="transparent"
                v-if="darkLogo"
                class="!absolute !top-2 !right-2 small-icon-button"
                @click.stop="removeImage('dark')"
                aria-label="Remove image"
              >
                <MIcon name="times" />
              </MButton>
              <div v-if="darkLogo" class="w-full">
                <img
                  loading="lazy"
                  :src="darkLogo"
                  alt="Company Logo Dark"
                  class="max-w-full max-h-40 object-contain mx-auto"
                />
              </div>
              <div v-else class="w-full">
                <MIcon name="cloud-upload" size="4x" class="text-primary" />
                <p class="text-sm text-white mb-2 m-0">
                  {{ t('drop_your_logo_here') }}
                </p>
                <p class="text-xs text-neutral-light m-0 leading-normal">
                  {{ t('supported_file_formats') }}<br />
                  {{ t('better_resolution') }}
                </p>
              </div>
            </div>
            <input
              ref="darkLogoInput"
              type="file"
              accept="image/png,image/jpeg,image/gif,image/jpg"
              class="hidden"
              @change="handleFileChange($event, 'dark')"
            />
            <div class="p-4 bg-neutral-darker rounded text-center">
              <img
                loading="lazy"
                v-if="darkLogo"
                :src="darkLogo"
                alt="Preview Dark"
                class="max-h-16 mx-auto"
              />
              <div v-else class="max-h-16 flex items-center justify-center">
                <MIcon name="image" size="lg" class="text-neutral-light" />
              </div>
              <p class="text-xs text-neutral-light mt-2 m-0">
                {{ t('preview') }}
              </p>
            </div>
          </div>
        </MCol>

        <!-- Favicon -->
        <MCol :span="8">
          <div class="bg-white border border-neutral-lighter rounded-lg p-5 h-full">
            <h3 class="text-base font-semibold text-neutral-darkest mb-4">
              {{ t('favicon') }}
            </h3>
            <div
              class="border-2 border-dashed border-neutral-lighter rounded-lg p-8 text-center cursor-pointer hover:border-primary hover:bg-primary-lightest transition-all min-h-[200px] flex items-center justify-center mb-4 relative"
              :class="dragging.favicon ? 'border-primary bg-primary-lightest' : ''"
              @click="triggerUpload('favicon')"
              @dragover.prevent="onDragOver('favicon')"
              @dragleave="onDragLeave('favicon')"
              @drop.prevent="onDrop($event, 'favicon')"
            >
              <MButton
                variant="transparent"
                v-if="favicon"
                class="!absolute !top-2 !right-2 small-icon-button"
                @click.stop="removeImage('favicon')"
                aria-label="Remove favicon"
              >
                <MIcon name="times" />
              </MButton>
              <div v-if="favicon" class="w-full">
                <img
                  loading="lazy"
                  :src="favicon"
                  alt="Favicon"
                  class="max-w-full max-h-16 object-contain mx-auto"
                />
              </div>
              <div v-else class="w-full">
                <MIcon name="cloud-upload" size="4x" class="text-primary" />
                <p class="text-sm text-neutral mb-2 m-0">
                  {{ t('drop_your_logo_here') }}
                </p>
                <p class="text-xs text-neutral-light m-0 leading-normal">
                  {{ t('16px_better_resolution') }}
                </p>
              </div>
            </div>
            <input
              ref="faviconInput"
              type="file"
              accept="image/png,image/jpeg,image/jpg"
              class="hidden"
              @change="handleFileChange($event, 'favicon')"
            />
            <div class="p-4 rounded text-center">
              <div class="inline-flex items-center justify-center">
                <img
                  loading="lazy"
                  v-if="favicon"
                  :src="favicon"
                  alt="Favicon Preview"
                  class="w-8 h-8 object-contain"
                />
                <MIcon v-else name="image" size="lg" class="text-neutral-light w-8 h-8" />
              </div>
              <p class="text-xs text-neutral mt-2 m-0">{{ t('preview') }}</p>
            </div>
          </div>
        </MCol>
      </MRow>

      <!-- Select Theme -->
      <MRow>
        <MCol :span="24">
          <div class="bg-white border border-neutral-lighter rounded-lg p-5">
            <p class="mb-4 m-0">{{ t('select_theme') }}</p>
            <div class="flex items-center gap-3">
              <FlotoDropdownPicker
                v-model="selectedColorPallette"
                :allow-clear="false"
                as-input
                class="w-64"
                :options="colorOptions"
              />
              <MButton @click="openPreview" variant="default">{{ t('preview') }}</MButton>
            </div>
          </div>
        </MCol>
      </MRow>
    </div>

    <!-- Theme Preview Modal -->
    <MModal
      v-model:open="isPreviewOpen"
      :title="t('theme_preview')"
      width="900px"
      @cancel="isPreviewOpen = false"
    >
      <template #title>
        <div class="flex items-center justify-between">
          <span class="text-lg font-semibold text-neutral-darkest m-0">{{
            t('theme_preview')
          }}</span>
          <MIcon name="times" class="text-light cursor-pointer" @click="isPreviewOpen = false" />
        </div>
      </template>
      <div class="preview-container">
        <img
          loading="lazy"
          v-if="previewImageSrc"
          :src="previewImageSrc"
          @error="useAssetsFallback"
          :alt="t('theme_preview')"
          class="w-full h-auto object-contain rounded-lg"
        />
        <div v-else class="text-center py-8 text-neutral">
          {{ t('please_select_theme_to_preview') }}
        </div>
      </div>
      <template #footer>
        <span />
      </template>
    </MModal>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import isEqual from 'lodash/isEqual'
import { useBrandingStore } from '@/state/branding/brandingStore'
import { useBrandingMethods } from '@/state/branding/helpers'
import api from '@/api'
import {
  transformColorPaletteForClient,
  defaultColorPalette,
} from '@/modules/organization/views/theme/utils'
import {
  blueMagentaColorPallette,
  greenColorPallette,
  redColorPallette,
  orangeColorPallette,
  blueColorPallette,
} from '@/modules/organization/helpers/color-pallette'
import { useI18n } from '@/composables/useI18n'
import { updateTenantPrefrencesApi } from '@/modules/organization/tenant-prefrences-api'
import { useNotifications } from '@/composables/useNotifications'
defineOptions({
  name: 'BrandingStep',
})

const { t } = useI18n()
const { errorNotification } = useNotifications()

// Default logos - Using Motadata logo from assets
const defaultLightLogo = new URL('@assets/images/logo/motadata_full.png', import.meta.url).href
const defaultDarkLogo = new URL('@assets/images/logo/motadata_full_white.png', import.meta.url).href
const defaultFavicon = new URL('@assets/images/logo/motadata.png', import.meta.url).href
// Template refs for file inputs

const lightLogoInput = ref(null)
const darkLogoInput = ref(null)
const faviconInput = ref(null)

// Consolidated image state management
const images = reactive({
  light: {
    preview: null,
    attachment: null,
  },
  dark: {
    preview: null,
    attachment: null,
  },
  favicon: {
    preview: null,
    attachment: null,
  },
})

// Computed properties for backward compatibility with template
const lightLogo = computed(() => images.light.preview)
const darkLogo = computed(() => images.dark.preview)
const favicon = computed(() => images.favicon.preview)

const colorPalletteValueMap = {
  blue_magenta: blueMagentaColorPallette,
  green: greenColorPallette,
  red: redColorPallette,
  orange: orangeColorPallette,
  blue: blueColorPallette,
}

const paletteKeys = ['default', ...Object.keys(colorPalletteValueMap)]
const defaultClientPalette = transformColorPaletteForClient(defaultColorPalette)

const buildPaletteForSelection = (selectionKey) => {
  const key = paletteKeys.includes(selectionKey) ? selectionKey : 'default'
  const base = { ...defaultClientPalette }
  const preset = colorPalletteValueMap[key]
  return preset ? { ...base, ...preset } : base
}

const findMatchingPaletteKey = (storedPalette) => {
  if (!storedPalette || typeof storedPalette !== 'object') {
    return 'default'
  }
  return (
    paletteKeys.find((key) => isEqual(buildPaletteForSelection(key), storedPalette)) || 'default'
  )
}

const paletteLabelKeyMap = {
  default: 'default',
  blue_magenta: 'blue_magenta',
  green: 'green',
  red: 'red',
  orange: 'orange',
  blue: 'blue',
}

// Theme dropdown (match branding module)
const colorOptions = computed(() =>
  paletteKeys.map((key) => {
    const palette = buildPaletteForSelection(key)
    const labelKey = paletteLabelKeyMap[key] || key
    const primaryColor =
      palette['support-portal@@light_theme@@--primary'] ||
      palette['general@@light_theme@@--primary'] ||
      '#009ddc'
    return {
      text: t(labelKey),
      key,
      color: primaryColor,
    }
  })
)

const selectedColorPallette = ref('default')
const originalThemePalette = ref(buildPaletteForSelection('default'))
const isPreviewOpen = ref(false)

// Theme image mapping and helpers
// Build public URLs using Vite base path and URL-encoded filenames
const VITE_BASE = import.meta.env.BASE_URL || '/'

const themeFileNameMap = {
  default: 'Default.png',
  blue_magenta: 'Blue Magenta.png',
  green: 'Green.png',
  red: 'Red.png',
  orange: 'Orange.png',
  blue: 'Blue.png',
}
const buildPublicThemeUrl = (key) => {
  const file = themeFileNameMap[key] || themeFileNameMap.default
  return `${VITE_BASE}theme/${encodeURIComponent(file)}`
}

// Assets fallback mapping (bundled with app)
const assetsThemeImageMap = {
  default: new URL('@assets/images/theme/Default.png', import.meta.url).href,
  blue_magenta: new URL('@assets/images/theme/Blue Magenta.png', import.meta.url).href,
  green: new URL('@assets/images/theme/Green.png', import.meta.url).href,
  red: new URL('@assets/images/theme/Red.png', import.meta.url).href,
  orange: new URL('@assets/images/theme/Orange.png', import.meta.url).href,
  blue: new URL('@assets/images/theme/Blue.png', import.meta.url).href,
}

const brandingStore = useBrandingStore()
const branding = computed(() => brandingStore.branding)
const { fetchBranding, updateBranding } = useBrandingMethods()
const previewImageSrc = ref('')

// Image type mapping for cleaner code
const inputRefs = {
  light: lightLogoInput,
  dark: darkLogoInput,
  favicon: faviconInput,
}

// Methods
const triggerUpload = (type) => {
  inputRefs[type]?.value?.click()
}

const readAndSetFile = async (file, type) => {
  if (!file || !images[type]) return

  // Read file and set preview
  const reader = new FileReader()
  reader.onload = (e) => {
    images[type].preview = e.target.result
  }
  reader.readAsDataURL(file)

  // Upload immediately and keep returned attachment for save
  const result = await uploadFile(file)
  if (result) {
    images[type].attachment = result
  } else {
    removeImage(type)
  }
}

const handleFileChange = (event, type) => {
  const file = event.target.files[0]
  readAndSetFile(file, type)
}

const removeImage = (type) => {
  if (!images[type]) return
  images[type].preview = null
  images[type].attachment = null
  // Clear the file input
  if (inputRefs[type]?.value) {
    inputRefs[type].value.value = ''
  }
}

// Drag & Drop state and handlers
const dragging = reactive({
  light: false,
  dark: false,
  favicon: false,
})

const onDragOver = (type) => {
  dragging[type] = true
}

const onDragLeave = (type) => {
  dragging[type] = false
}

const onDrop = (event, type) => {
  dragging[type] = false
  const file = event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files[0]
  if (file) {
    readAndSetFile(file, type)
  }
}

const syncLogosFromBranding = () => {
  // Simple: just sync from server on initial load
  images.light.preview = branding.value?.logoSrc || null
  images.dark.preview = branding.value?.darkThemeLogoSrc || null
  images.favicon.preview = branding.value?.faviconSrc || null
  images.light.loading = false
  images.dark.loading = false
  images.favicon.loading = false
}

// Initialize branding data
const initializeBranding = async () => {
  try {
    await fetchBranding()
    syncLogosFromBranding()

    const existingThemePalette =
      branding.value?.themeColorPalette && typeof branding.value.themeColorPalette === 'object'
        ? branding.value.themeColorPalette
        : {}
    const storedPortalPalette =
      existingThemePalette['technician-portal'] || existingThemePalette['support-portal'] || null

    const detectedKey = findMatchingPaletteKey(storedPortalPalette)
    selectedColorPallette.value = detectedKey
    originalThemePalette.value = storedPortalPalette
      ? { ...storedPortalPalette }
      : buildPaletteForSelection(detectedKey)
  } catch (e) {
    // ignore
  }
}

// Branding: fetch and save theme selection
onMounted(async () => {
  await initializeBranding()
})

const openPreview = () => {
  const key = selectedColorPallette.value || 'default'
  // Try public URL first (respects base path, encodes spaces)
  previewImageSrc.value = buildPublicThemeUrl(key)
  isPreviewOpen.value = true
}

const useAssetsFallback = () => {
  const key = selectedColorPallette.value || 'default'
  previewImageSrc.value = assetsThemeImageMap[key] || assetsThemeImageMap.default
}

// Upload helper
const uploadFile = async (file) => {
  try {
    if (!file) return null
    const formData = new FormData()
    formData.append('file', file, file.name)
    // Use internal upload endpoint for branding images
    const data = await api.post(
      '/internal/upload/file?event=image_upload&model=branding',
      formData,
      {
        notify: false,
        loader: true,
        headers: { 'Content-Type': 'multipart/form-data' },
      }
    )
    // Normalize to attachment shape expected by branding update (realName/refFileName)
    if (data && (data.realName || data.refFileName)) {
      return { realName: data.realName, refFileName: data.refFileName }
    }
    return data
  } catch (error) {
    errorNotification({
      description: error.response?.data?.userMessage || error.message || 'File upload failed',
    })
    return null
  }
}

// Build theme palette per selection
const saveBranding = async () => {
  // Always save branding to ensure logo/favicon updates are persisted
  // Build theme palette for current selection

  const nextPalette = buildPaletteForSelection(selectedColorPallette.value)

  // Theme palette
  const existingThemePalette =
    branding.value?.themeColorPalette && typeof branding.value.themeColorPalette === 'object'
      ? branding.value.themeColorPalette
      : {}

  const updatedThemeColorPalette = {
    ...existingThemePalette,
    'support-portal': nextPalette,
    'technician-portal': nextPalette,
  }

  // Prepare payload for updateBranding
  const payload = {
    ...branding.value,
    ...(images.light.attachment ? { logo: [images.light.attachment] } : {}),
    ...(images.dark.attachment ? { darkThemeLogo: [images.dark.attachment] } : {}),
    ...(images.favicon.attachment ? { favicon: [images.favicon.attachment] } : {}),

    themeColorPalette: updatedThemeColorPalette,
  }
  const baseUrl = window.location.origin
  await updateTenantPrefrencesApi({ baseUrl }, null, { notify: false })
  await updateBranding({ payload, msg: 'Branding' })

  // Clear attachments after save to prevent duplicate uploads
  images.light.attachment = null
  images.dark.attachment = null
  images.favicon.attachment = null

  // Update theme palette

  originalThemePalette.value = { ...nextPalette }
}

defineExpose({
  saveBranding,
})
</script>

<style lang="less" scoped>
// No custom styles - using Tailwind and M-components
</style>
