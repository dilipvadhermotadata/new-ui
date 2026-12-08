<template>
  <div class="canvas-container">
    <img
      v-if="canvasImage"
      class="canvas-image"
      :src="canvasImage"
      style="
        max-width: 100%;
        height: auto;
        image-rendering: crisp-edges;
        image-rendering: optimize-contrast;
        image-rendering: crisp-edges;
      "
    />
  </div>
</template>

<script setup>
import { generateId } from '@utils/id'
// fabric (~300KB) is loaded lazily in onMounted so it stays off the boot path.
import { ref, computed, watch, onMounted } from 'vue'

defineOptions({
  name: 'QRCodeLabelPrint',
})

const props = defineProps({
  qrAttributes: {
    type: Array,
    default() {
      return []
    },
  },
  width: { type: [String, Number], required: true },
  height: { type: [String, Number], required: true },
})

const emit = defineEmits(['qrcode-image-loaded'])

// const canvasId = generateId() // No longer identifying by DOM ID
const canvasImage = ref(undefined)
let canvas = null

const getWidth = computed(() => props.width * 96)
const getHeight = computed(() => props.height * 96)

watch(
  () => props.width,
  (newValue) => {
    if (canvas) {
      canvas.setDimensions({ width: newValue * 96 })
      canvas.renderAll()
    }
  }
)

watch(
  () => props.height,
  (newValue) => {
    if (canvas) {
      canvas.setDimensions({ height: newValue * 96 })
      canvas.renderAll()
    }
  }
)

const loadCanvasTemplate = (templateJSON) => {
  if (!canvas) return
  canvas
    .loadFromJSON(templateJSON)
    .then(() => {
      // Add a small delay for rendering to ensure everything is ready
      setTimeout(() => {
        canvas.interactive = false

        // Disable selection and events for all objects
        canvas.getObjects().forEach((object) => {
          object.selectable = false // Cannot be selected
          object.evented = false // Ignores events like mouse clicks
        })

        // Reapply custom controls after loading
        canvas.renderAll()
        canvasImage.value = canvas.toDataURL({
          format: 'png',
          quality: 1.0,
          multiplier: 2, // Higher resolution for crisp QR codes
        })
        emit('qrcode-image-loaded')
      }, 50)
    })
    .catch((err) => {})
}

onMounted(async () => {
  // Create a detached canvas element
  const canvasEl = document.createElement('canvas')
  // canvasEl.id = generateId()

  // Deferred until the label print view actually mounts.
  const { Canvas } = await import('fabric')

  setTimeout(() => {
    canvas = new Canvas(canvasEl, {
      width: getWidth.value,
      height: getHeight.value,
      backgroundColor: '#fff',
      // border: '1px solid',
      borderColor: '#dee5ed',
      interactive: false,
    })
  })
  setTimeout(() => {
    loadCanvasTemplate({
      objects: props.qrAttributes,
      version: '6.5.4',
      background: '#fff',
    })
  }, 100)
})
</script>
<style>
.canvas-container {
  outline: 1px solid var(--border-color);
}
</style>
