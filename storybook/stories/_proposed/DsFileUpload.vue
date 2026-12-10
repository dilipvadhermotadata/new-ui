<!--
  Proposed FileUpload (Suggested Design System). One component for every
  attachment and upload in the product.

  variant   dropzone | button | link             (default: dropzone)
  files     [{ name, size, status: uploading | done | error, progress, error }]
  help      accepted types / max size text, shown under the trigger
  multiple, disabled, invalid
  forceState  Storybook only: 'dragover'
  emits     select, remove(file), retry(file)
-->
<template>
  <div class="ds-upload" :class="[`ds-upload--${variant}`]">
    <div
      v-if="variant === 'dropzone'"
      class="ds-upload__zone"
      :class="[(forceState === 'dragover' || dragging) && 'ds-upload__zone--over', disabled && 'ds-upload__zone--disabled', invalid && 'ds-upload__zone--invalid']"
      role="button"
      :tabindex="disabled ? -1 : 0"
      :aria-disabled="disabled || undefined"
      @dragover.prevent="!disabled && (dragging = true)"
      @dragleave="dragging = false"
      @drop.prevent="onDrop"
      @click="pick"
      @keydown.enter.prevent="pick"
      @keydown.space.prevent="pick"
    >
      <DsIcon name="lucide-upload" size="md" class="ds-upload__zone-icon" />
      <div class="ds-upload__zone-text">
        <template v-if="forceState === 'dragover' || dragging">Drop files to upload</template>
        <template v-else>Drag files here or <span class="ds-upload__browse">browse</span></template>
      </div>
      <div v-if="help" class="ds-upload__help">{{ help }}</div>
    </div>

    <div v-else class="ds-upload__trigger">
      <DsButton :variant="variant === 'link' ? 'link' : 'secondary'" size="md" :disabled="disabled" @click="pick">
        <template #leading><DsIcon name="lucide-paperclip" size="sm" /></template>
        {{ label || (variant === 'link' ? 'Attach' : multiple ? 'Attach files' : 'Attach file') }}
      </DsButton>
      <span v-if="help" class="ds-upload__help">{{ help }}</span>
    </div>

    <input ref="input" type="file" class="ds-upload__input" :multiple="multiple" :accept="accept" :disabled="disabled" tabindex="-1" aria-hidden="true" @change="onPick" />
    <div v-if="invalid && error" class="ds-upload__error" role="alert">{{ error }}</div>

    <ul v-if="list.length" class="ds-upload__list">
      <li v-for="f in list" :key="f.uid || f.name" class="ds-upload__file" :class="`ds-upload__file--${f.status || 'done'}`">
        <DsIcon :name="f.status === 'error' ? 'circle-alert' : 'lucide-file-text'" size="sm" class="ds-upload__file-icon" />
        <div class="ds-upload__file-body">
          <div class="ds-upload__file-row">
            <span class="ds-upload__file-name">{{ f.name }}</span>
            <span class="ds-upload__file-meta">
              <template v-if="f.status === 'uploading'">{{ f.progress }}%</template>
              <template v-else-if="f.status === 'error'">{{ f.error || 'Upload failed' }}</template>
              <template v-else>{{ f.size }}</template>
            </span>
          </div>
          <div v-if="f.status === 'uploading'" class="ds-upload__bar" role="progressbar" :aria-valuenow="f.progress" aria-valuemin="0" aria-valuemax="100">
            <span :style="{ width: f.progress + '%' }" />
          </div>
        </div>
        <DsButton v-if="f.status === 'error'" variant="tertiary" size="sm" @click="$emit('retry', f)">Retry</DsButton>
        <DsButton variant="tertiary" size="sm" icon-only :aria-label="f.status === 'uploading' ? `Cancel ${f.name}` : `Remove ${f.name}`" :disabled="disabled" @click="remove(f)">
          <DsIcon name="lucide-x" size="sm" />
        </DsButton>
      </li>
    </ul>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue'
import DsButton from './DsButton.vue'
import DsIcon from './DsIcon.vue'

defineOptions({ name: 'DsFileUpload' })
const props = defineProps({
  variant: { type: String, default: 'dropzone', validator: (v) => ['dropzone', 'button', 'link'].includes(v) },
  files: { type: Array, default: () => [] },
  label: { type: String, default: undefined },
  help: { type: String, default: undefined },
  error: { type: String, default: undefined },
  multiple: { type: Boolean, default: true },
  disabled: { type: Boolean, default: false },
  invalid: { type: Boolean, default: false },
  accept: { type: String, default: undefined },
  forceState: { type: String, default: undefined },
})
const emit = defineEmits(['select', 'remove', 'retry'])
const dragging = ref(false)
// Files picked here are listed right away (the upload itself is the app's job).
const list = ref([...props.files])
watch(() => props.files, (f) => (list.value = [...f]))
const input = ref(null)
const size = (n) => (n >= 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`)
const add = (fileList) => {
  const picked = [...(fileList || [])]
  if (!picked.length) return
  const items = picked.map((f) => ({ uid: `${f.name}-${f.size}-${f.lastModified}`, name: f.name, size: size(f.size), status: 'done', file: f }))
  list.value = props.multiple ? [...list.value, ...items] : items.slice(0, 1)
  emit('select', picked)
}
const pick = () => { if (!props.disabled) input.value?.click() }
const onPick = (e) => { add(e.target.files); e.target.value = '' }
const onDrop = (e) => { dragging.value = false; if (!props.disabled) add(e.dataTransfer?.files) }
const remove = (f) => { list.value = list.value.filter((x) => x !== f); emit('remove', f) }
</script>

<style>
.ds-upload { display: flex; flex-direction: column; gap: 8px; font-size: var(--ds-text-body); color: var(--page-text-color); }
.ds-upload__input { display: none; }
.ds-upload__zone {
  display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px;
  min-height: 112px; padding: 16px; box-sizing: border-box;
  border: 1px dashed var(--border-color); border-radius: 4px;
  background: var(--page-background-color); text-align: center; cursor: pointer;
  transition: border-color 0.15s, background-color 0.15s;
}
.ds-upload__zone:hover:not(.ds-upload__zone--disabled) { border-color: var(--border-color-input-hover); background: var(--neutral-lightest); }
.ds-upload__zone:focus-visible { outline: 2px solid var(--primary); outline-offset: 2px; }
.ds-upload__zone--over { border-style: solid; border-color: var(--primary); background: var(--primary-faded-bg); }
.ds-upload__zone--invalid { border-color: var(--secondary-red); }
.ds-upload__zone--disabled { background: var(--bg-disabled); color: var(--button-disabled-text); cursor: not-allowed; }
.ds-upload__zone-icon { color: var(--neutral-regular); }
.ds-upload__zone--over .ds-upload__zone-icon { color: var(--primary); }
.ds-upload__browse { color: var(--page-link-color); font-weight: 500; }
.ds-upload__zone--disabled .ds-upload__browse { color: inherit; }
.ds-upload__help { font-size: var(--ds-text-small); color: var(--neutral-regular); }
.ds-upload__trigger { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
.ds-upload__error { font-size: var(--ds-text-small); color: var(--secondary-red); }
.ds-upload__list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 4px; }
.ds-upload__file {
  display: flex; align-items: center; gap: 8px;
  padding: 6px 4px 6px 10px; border: 1px solid var(--border-color); border-radius: 4px;
}
.ds-upload__file--error { border-color: var(--secondary-red); background: var(--red-50); }
.ds-upload__file-icon { color: var(--neutral-regular); flex: none; }
.ds-upload__file--error .ds-upload__file-icon { color: var(--secondary-red); }
.ds-upload__file-body { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 4px; }
.ds-upload__file-row { display: flex; align-items: baseline; gap: 8px; }
.ds-upload__file-name { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: var(--ds-text-body); }
.ds-upload__file-meta { font-size: var(--ds-text-small); color: var(--neutral-regular); white-space: nowrap; }
.ds-upload__file--error .ds-upload__file-meta { color: var(--secondary-red); }
.ds-upload__bar { height: 4px; border-radius: 2px; background: var(--neutral-lighter); overflow: hidden; }
.ds-upload__bar span { display: block; height: 100%; background: var(--primary); border-radius: 2px; }
</style>
