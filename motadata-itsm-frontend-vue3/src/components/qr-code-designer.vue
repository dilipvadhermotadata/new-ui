<template>
  <div class="designer-container">
    <div class="flex">
      <div>
        <div class="canvas-container bg-neutral-lightest m-1">
          <canvas id="fabricCanvas" :key="renderCount"></canvas>
          <div id="rich-editor-contaniner" ref="editor" class="flex flex-col editor-container">
            <div class="flex flex-1 editor-menu-bar">
              <div class="flex items-center">
                <EditorButton class="mr-1" :title="`${t('add_paragraph')}`" @click="addText">
                  <MIcon name="paragraph" />
                </EditorButton>
                <EditorButton class="mr-1" :title="t('bold')" @click="toggleBold">
                  <MIcon name="bold" />
                </EditorButton>
                <EditorButton class="mr-1" :title="t('italic')" @click="toggleItalic">
                  <MIcon name="italic" />
                </EditorButton>
                <EditorButton class="mr-1" :title="t('underline')" @click="toggleUnderline">
                  <MIcon name="underline" />
                </EditorButton>
                <FontSizePicker class="mr-1" @update:model-value="handleChangeFontSize">
                  <template #trigger>
                    <EditorButton :title="t('font_size')">
                      <MIcon name="font-size" />
                    </EditorButton>
                  </template>
                </FontSizePicker>
                <FontFamilyPicker class="mr-1" @update:model-value="handleChangeFontFamily">
                  <template #trigger>
                    <EditorButton :title="t('font_family')">
                      <MIcon name="font" />
                    </EditorButton>
                  </template>
                </FontFamilyPicker>
                <ColorPicker
                  class="mr-1"
                  :model-value="fontColor"
                  @update:model-value="handleChangeFontColor"
                >
                  <template #trigger>
                    <EditorButton :title="t('text_color')">
                      <MIcon name="text-color" size="lg" />
                    </EditorButton>
                  </template>
                </ColorPicker>
                <MPopover
                  ref="imagePopover"
                  placement="bottomRight"
                  :overlay-style="{ width: '300px' }"
                  @show="imageFile = []"
                >
                  <template #trigger>
                    <EditorButton :title="t('image')">
                      <MIcon name="image" />
                    </EditorButton>
                  </template>
                  <FlotoForm @submit="handleImageSubmit">
                    <FlotoFormItem v-model="imageFile" rules="required" :label="t('image')">
                      <FlotoAttachment
                        v-model="imageFile"
                        as-link
                        ignore-preference-validation
                        :max-files="1"
                        :button-text="t('select_image')"
                        :allowed-extensions="['png', 'jpg', 'jpeg']"
                      />
                    </FlotoFormItem>
                    <template #submit>
                      <div class="flex justify-end">
                        <MButton type="submit" size="small" class="mx-1">
                          {{ t('add') }}
                        </MButton>
                        <MButton size="small" variant="default" @click="imagePopover?.hide()">
                          {{ t('cancel') }}
                        </MButton>
                      </div>
                    </template>
                  </FlotoForm>
                </MPopover>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div class="mx-2">
        <h6 style="color: var(--text-color-common-secondary)">{{ tc('asset_parameters') }}</h6>
        <div v-for="field in assetQrFields" :key="field.key">
          <MTooltip>
            <template #trigger>
              <MTag
                variant="default"
                :closable="false"
                class="!mb-1 cursor-pointer"
                @click="
                  handleCopyField(
                    `${field.name}: {#${field.customField ? field.name : field.key}#}`
                  )
                "
              >
                {{ `${field.name}: {#${field.customField ? field.name : field.key}#}` }}
              </MTag>
            </template>
            {{ tc('click_to_copy') }}
          </MTooltip>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount, watch, markRaw, shallowRef } from 'vue'
import { useToasts } from '@ui/services/toast'
import { useI18n } from '@/composables/useI18n'
import EditorButton from '@components/editor/editor-button.vue'
import FontSizePicker from '@components/data-picker/font-size-picker.vue'
import FontFamilyPicker from '@components/data-picker/font-family-picker.vue'
import ColorPicker from '@components/color-picker.vue'
import { copyToClipboard } from '@utils/copy-to-clipboard'
import { assetQRSupportDataApi } from '@modules/organization/tenant-prefrences-api'
import { buildImageUrlFromRefFileName } from '@data/attachment'
import { dummyQRCode } from '@modules/asset-management/utils/qr-code-default-data'
// fabric (~300KB) is loaded lazily in onMounted so it stays off the boot path.
let fabric = null
let Canvas = null
let Textbox = null
let FabricImage = null
let unmounted = false

// Defaults applied to new textboxes and used to reset when the picker's
// "Default" option is chosen (its value is the literal string 'Default').
const DEFAULT_TEXT_FONT_SIZE = 16
const DEFAULT_TEXT_FONT_FAMILY = `"PT Sans", sans-serif`

defineOptions({
  name: 'QRCodeDesigner',
})

const props = defineProps({
  defaultData: {
    type: Object,
    default() {
      return {}
    },
  },
  width: { type: [String, Number], required: true },
  height: { type: [String, Number], required: true },
  isEditing: { type: Boolean, default: false },
})

const emit = defineEmits(['change'])

// Composables
const { t, tc } = useI18n()
const { errorToast } = useToasts()

// Template refs
const editor = ref(null)
const imagePopover = ref(null)

// Reactive data
// NOTE: fabric.js relies on referential identity of the Canvas and its objects.
// A deep-reactive ref wraps them in a Proxy, which corrupts that identity
// (getActiveObject() no longer === the stored object) and breaks selection,
// resizing, in-place text editing and deletion. Keep fabric instances raw.
const canvas = shallowRef(null)
const selectedObject = shallowRef(null)
const renderCount = ref(1)
const assetQrFields = ref({})
const fontColor = ref('#000000')
const imageFile = ref([])

// Computed
const getWidth = computed(() => props.width * 96)
const getHeight = computed(() => props.height * 96)

// Watchers
watch(
  () => props.width,
  (newValue) => {
    if (canvas.value) {
      canvas.value.setDimensions({ width: newValue * 96 })
      canvas.value.renderAll()
    }
  }
)

watch(
  () => props.height,
  (newValue) => {
    if (canvas.value) {
      canvas.value.setDimensions({ height: newValue * 96 })
      canvas.value.renderAll()
    }
  }
)

// Methods
const getAssetQrFields = () => {
  assetQRSupportDataApi().then((data) => {
    assetQrFields.value = Object.freeze(data)
  })
}

const handleChangeImage = (data) => {
  const refFileName = ((data || [])[0] || {}).refFileName
  if (refFileName) {
    const imgUrl = buildImageUrlFromRefFileName(refFileName)
    addImage(imgUrl)
  }
}

const deleteIconConfig = () => {
  const deleteIcon =
    "data:image/svg+xml,%3C%3Fxml version='1.0' encoding='utf-8'%3F%3E%3C!DOCTYPE svg PUBLIC '-//W3C//DTD SVG 1.1//EN' 'http://www.w3.org/Graphics/SVG/1.1/DTD/svg11.dtd'%3E%3Csvg version='1.1' id='Ebene_1' xmlns='http://www.w3.org/2000/svg' xmlns:xlink='http://www.w3.org/1999/xlink' x='0px' y='0px' width='595.275px' height='595.275px' viewBox='200 215 230 470' xml:space='preserve'%3E%3Ccircle style='fill:%23F44336;' cx='299.76' cy='439.067' r='218.516'/%3E%3Cg%3E%3Crect x='267.162' y='307.978' transform='matrix(0.7071 -0.7071 0.7071 0.7071 -222.6202 340.6915)' style='fill:white;' width='65.545' height='262.18'/%3E%3Crect x='266.988' y='308.153' transform='matrix(0.7071 0.7071 -0.7071 0.7071 398.3889 -83.3116)' style='fill:white;' width='65.544' height='262.179'/%3E%3C/g%3E%3C/svg%3E"

  const deleteImg = document.createElement('img')
  deleteImg.src = deleteIcon
  const config = new fabric.Control({
    x: 0.5,
    y: -0.5,
    offsetY: -16,
    offsetX: 16,
    cursorStyle: 'pointer',
    mouseUpHandler: deleteObject,
    render: renderIcon(deleteImg),
    cornerSize: 16,
  })
  return config
}

const deleteObject = (_eventData, transform) => {
  const canvasInstance = transform.target.canvas
  canvasInstance.remove(transform.target)
  canvasInstance.requestRenderAll()
}

const renderIcon = (icon) => {
  return function (ctx, left, top, _styleOverride, fabricObject) {
    const size = this.cornerSize
    ctx.save()
    ctx.translate(left, top)
    ctx.rotate(fabric.util.degreesToRadians(fabricObject.angle))
    ctx.drawImage(icon, -size / 2, -size / 2, size, size)
    ctx.restore()
  }
}

const addCustomControlsToObject = (object) => {
  object.controls.deleteControl = deleteIconConfig()
}

const saveCanvasTemplate = () => {
  // TFS-42935 L2: fabric is still loading, so nothing can have been edited yet.
  if (!canvas.value) return props.defaultData
  return canvas.value.toJSON()
}

const loadCanvasTemplate = (templateJSON) => {
  canvas.value.loadFromJSON(templateJSON, () => {
    // Add a small delay for rendering
    setTimeout(() => {
      // Reapply custom controls after loading
      canvas.value.getObjects().forEach((object) => {
        if (!(object.src && /(data:image\/[^;]+;base64[^"]+)/.test(object.src))) {
          addCustomControlsToObject(object)
        }
      })
      canvas.value.renderAll()
    }) // 50ms delay
  })
}

const keepObjectWithinBounds = (event) => {
  const obj = event.target
  const canvasWidth = canvas.value.width
  const canvasHeight = canvas.value.height

  // Ensure the object stays within the canvas
  if (obj.left < 0) {
    obj.left = 0
  }
  if (obj.top < 0) {
    obj.top = 0
  }
  if (obj.left + obj.width * obj.scaleX > canvasWidth) {
    obj.left = canvasWidth - obj.width * obj.scaleX
  }
  if (obj.top + obj.height * obj.scaleY > canvasHeight) {
    obj.top = canvasHeight - obj.height * obj.scaleY
  }
}

const keepObjectScalingWithinBounds = (event) => {
  const obj = event.target
  const canvasWidth = canvas.value.width
  const canvasHeight = canvas.value.height

  const scaledWidth = obj.width * obj.scaleX
  const scaledHeight = obj.height * obj.scaleY

  // Prevent scaling beyond canvas width (right boundary)
  if (obj.left + scaledWidth > canvasWidth) {
    obj.scaleX = (canvasWidth - obj.left) / obj.width
  }

  // Prevent scaling beyond canvas height (bottom boundary)
  if (obj.top + scaledHeight > canvasHeight) {
    obj.scaleY = (canvasHeight - obj.top) / obj.height
  }

  // Prevent scaling beyond canvas width (left boundary)
  if (obj.left < 0) {
    const newWidth = obj.width * obj.scaleX + obj.left
    obj.scaleX = newWidth / obj.width
    obj.left = 0
  }

  // Prevent scaling beyond canvas height (top boundary)
  if (obj.top < 0) {
    const newHeight = obj.height * obj.scaleY + obj.top
    obj.scaleY = newHeight / obj.height
    obj.top = 0
  }

  // Prevent scaling smaller than a minimum size
  const minSize = 20 // Minimum width or height in pixels
  if (scaledWidth < minSize) {
    obj.scaleX = minSize / obj.width
  }
  if (scaledHeight < minSize) {
    obj.scaleY = minSize / obj.height
  }
}

const addText = () => {
  const canvasWidth = canvas.value.getWidth()
  const canvasHeight = canvas.value.getHeight()

  // Default position for the new Textbox
  let left = 50
  let top = 50

  // Check existing objects and find a blank area
  const objects = canvas.value.getObjects()
  for (let obj of objects) {
    const bounds = obj.getBoundingRect()
    // Avoid overlap by adjusting position
    if (left < bounds.left + bounds.width + 10) {
      left = bounds.left + bounds.width + 20 // Adjust further to the right
    }
    if (top < bounds.top + bounds.height + 10) {
      top = bounds.top + bounds.height + 20 // Adjust further down
    }
  }

  // Ensure the textbox stays within canvas boundaries
  if (left + 200 > canvasWidth) left = canvasWidth - 200
  if (top + 50 > canvasHeight) top = canvasHeight - 50
  const text = new Textbox(`Copy ${tc('asset_parameters')} here`, {
    id: `text-${Date.now()}`, // Unique ID
    left: left,
    top: top,
    width: 200,
    fontSize: DEFAULT_TEXT_FONT_SIZE,
    fontWeight: 'normal', // Normal or Bold
    fontStyle: 'normal', // Normal or Italic
    lockScalingFlip: true,
    textDecoration: 'none',
    fontFamily: DEFAULT_TEXT_FONT_FAMILY,
  })
  text.controls.deleteControl = deleteIconConfig()
  canvas.value.add(text)
}

const addImage = async (imageUrl) => {
  // Replace with your image URL
  try {
    const imgElement = await loadImage(imageUrl)
    const fabricImage = new FabricImage(imgElement, {
      id: `image-${Date.now()}`, // Unique ID
      left: 100,
      top: 100,
      scaleX: 0.5,
      scaleY: 0.5,
    })
    fabricImage.controls.deleteControl = deleteIconConfig()
    canvas.value.add(fabricImage)
    setTimeout(() => {
      canvas.value.bringObjectForward(fabricImage)
      canvas.value.renderAll()
    })
  } catch (error) {
    console.error('Error adding image:', error)
  }
}

const addQRCode = async () => {
  const qrData = dummyQRCode
  try {
    // Create an image element for the QR code
    const qrImage = await loadImage(qrData)

    // Create the QR code image on the canvas
    const fabricQRCode = new FabricImage(qrImage, {
      id: `qr-${Date.now()}`, // Unique ID
      left: 0,
      top: 0,
      scaleX: 0.5,
      scaleY: 0.5,
    })

    // Add the QR code to the canvas
    canvas.value.add(fabricQRCode)
  } catch (error) {
    console.error('Error generating QR code:', error)
  }
}

const loadImage = (url) => {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = 'anonymous' // Enable CORS for external images
    img.onload = () => resolve(img)
    img.onerror = (err) => reject(err)
    img.src = url
  })
}

const deleteSelected = () => {
  if (!canvas.value) return // TFS-42935 L2
  const activeObject = canvas.value.getActiveObject()
  if (activeObject) {
    canvas.value.remove(activeObject)
    canvas.value.discardActiveObject()
    canvas.value.requestRenderAll()
    selectedObject.value = null
  }
}

const onSelectionUpdated = () => {
  const activeObject = canvas.value.getActiveObject()
  selectedObject.value = activeObject
}

const onSelectionCleared = () => {
  selectedObject.value = null
}

const canvasModifiedCallback = () => {
  emit('change', canvas.value.toJSON())
}

const handleImageSubmit = () => {
  if (imageFile.value.length > 0) {
    const imgUrl = buildImageUrlFromRefFileName(imageFile.value[0].refFileName)
    addImage(imgUrl)
    imagePopover.value?.hide()
  }
}

const handleCopyField = (data) => {
  copyToClipboard(data)
}

const toggleBold = () => {
  const activeObject = canvas.value.getActiveObject()
  if (activeObject && activeObject.type === 'textbox') {
    activeObject.set('fontWeight', activeObject.fontWeight === 'bold' ? 'normal' : 'bold')
    canvas.value.renderAll()
  }
}

const toggleItalic = () => {
  const activeObject = canvas.value.getActiveObject()
  if (activeObject && activeObject.type === 'textbox') {
    activeObject.set('fontStyle', activeObject.fontStyle === 'italic' ? 'normal' : 'italic')
    canvas.value.renderAll()
  }
}

const handleChangeFontSize = (size) => {
  const activeObject = canvas.value.getActiveObject()
  if (activeObject && activeObject.type === 'textbox') {
    activeObject.set('fontSize', size === 'Default' ? DEFAULT_TEXT_FONT_SIZE : size)
    canvas.value.renderAll()
  }
}

const toggleUnderline = () => {
  const activeObject = canvas.value.getActiveObject()
  if (activeObject && activeObject.type === 'textbox') {
    activeObject.set('underline', !activeObject.underline)
    canvas.value.renderAll()
  }
}

const handleChangeFontFamily = (font) => {
  const activeObject = canvas.value.getActiveObject()
  if (activeObject && activeObject.type === 'textbox') {
    activeObject.set('fontFamily', font === 'Default' ? DEFAULT_TEXT_FONT_FAMILY : font)
    canvas.value.renderAll()
  }
}

const handleChangeFontColor = (color) => {
  const activeObject = canvas.value.getActiveObject()
  if (activeObject && activeObject.type === 'textbox') {
    activeObject.set('fill', color)
    canvas.value.renderAll()
  }
}

// Lifecycle
onBeforeUnmount(() => {
  unmounted = true
})

onMounted(async () => {
  getAssetQrFields()

  // Deferred until the designer actually mounts.
  let fabricModule
  try {
    fabricModule = await import('fabric')
  } catch {
    // Chunk fetch failed (offline / stale deploy).
    errorToast(t('something_went_wrong'))
    return
  }
  fabric = fabricModule
  Canvas = fabricModule.Canvas
  Textbox = fabricModule.Textbox
  FabricImage = fabricModule.Image

  setTimeout(() => {
    // TFS-42935 L2: unmounted while fabric was loading.
    if (unmounted) return
    canvas.value = markRaw(
      new Canvas('fabricCanvas', {
        width: getWidth.value,
        height: getHeight.value,
        backgroundColor: '#fff',
        border: '1px solid',
        borderColor: '#dee5ed',
      })
    )
    // Add event listener for object movement
    canvas.value.on('object:moving', keepObjectWithinBounds)
    canvas.value.on('object:scaling', keepObjectScalingWithinBounds)

    // Register event listeners for object selection
    canvas.value.on('selection:updated', onSelectionUpdated)
    canvas.value.on('selection:created', onSelectionUpdated)
    canvas.value.on('selection:cleared', onSelectionCleared)
    canvas.value.on('object:modified', canvasModifiedCallback)
  })

  setTimeout(() => {
    if (!props.isEditing) {
      addQRCode()
    } else if (props.defaultData) {
      loadCanvasTemplate(props.defaultData)
    }
  })
})

// Expose methods for parent component
defineExpose({
  saveCanvasTemplate,
  loadCanvasTemplate,
  deleteSelected,
})
</script>

<style>
.designer-container {
  display: flex;
  flex-direction: column;
  align-items: start;
}

.canvas-container {
  outline: 1px solid var(--border-color);
}
</style>

<style lang="less" scoped>
.editor-container {
  .editor {
    // stylelint-disable-next-line
    .__panel {
      margin-right: -18px !important;
    }

    div:focus {
      outline: 0 !important;
    }
  }

  .editor-menu-bar {
    background-color: var(--page-background-color);

    padding: 0.5rem;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
    display: flex flex-wrap;

    &.affixed {
      border: 1px solid var(--border-color);

      box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1);
    }
  }
  // .editor-menu-bar-bottom {
  //   border-bottom: 1px solid var(--border-color);

  //   padding: 0.5rem; box-shadow: 0 1px 3px rgba(0,0,0,0.1); display: flex; flex-wrap: wrap;
  //   &.affixed {
  //     border: 1px solid var(--border-color);

  //     box-shadow: 0 10px 15px -3px rgba(0,0,0,0.1);
  //   }
  // }
  .is-active,
  .@{ant-prefix}-btn:hover {
    color: var(--rich-text-box-color) !important;
    background-color: var(--rich-text-box-background-color) !important;
  }
}
</style>
<style lang="less">
.editor-container {
  ul,
  ol {
    font-size: inherit; /* Ensure the font size of the list marker matches the list item */
  }

  li {
    font-size: var(--li-font-size, inherit); /* Use a CSS variable to control font size */
  }
}
</style>
