<template>
  <div>
    <div ref="host" class="email-html-view block px-4 py-3" @dblclick="onDblClick" />
    <ImagePreviewModal v-model:open="previewOpen" :image-src="previewSrc" />
  </div>
</template>

<script setup>
import { ref, watch, onMounted } from 'vue'
import { cleanRawHtml, renderIsolatedHtml } from '@/editor/extensions/RawHtmlBlock'
import ImagePreviewModal from '@/editor/components/image-preview-modal.vue'

defineOptions({ name: 'EmailHtmlView' })

// Plain DOM, not ProseMirror: the editor's atom node blocked mouse selection and copy.
const props = defineProps({
  html: { type: String, default: '' },
})

const host = ref(null)
const previewOpen = ref(false)
const previewSrc = ref('')

// Without inheritFont, all:initial drops portal replies to the browser default (serif, 16px).
// Mail's own inline fonts still win.
const render = () => {
  if (!host.value) return
  renderIsolatedHtml(host.value, cleanRawHtml(props.html), { inheritFont: true })
}

// Same gesture as the rich editor's image node view: double-click opens the preview.
const onDblClick = (event) => {
  const img = event.composedPath().find((el) => el.tagName === 'IMG')
  if (!img?.src) return
  event.preventDefault()
  previewSrc.value = img.src
  previewOpen.value = true
}

onMounted(render)
watch(() => props.html, render)
</script>
