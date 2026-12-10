<!--
  Proposed RichTextEditor (Suggested Design System). One editor for
  descriptions, notes, replies and templates. Rendered as a static mock here:
  the product keeps its editor engine, this defines the frame around it.

  toolbar     full | basic | none                   (default: basic)
  minRows     min height in text rows (default 5); maxHeight in px, then it scrolls
  placeholder, disabled, readonly, invalid
  mention     show the @mention chip example
  attachments [{ name, size }]
  maxLength   shows "used / max" under the editor
  forceState  Storybook only: 'focus'
-->
<template>
  <div
    class="ds-rte"
    :class="[forceState === 'focus' && 'ds-rte--focus', invalid && 'ds-rte--invalid', disabled && 'ds-rte--disabled', readonly && 'ds-rte--readonly']"
  >
    <div v-if="toolbar !== 'none' && !readonly" class="ds-rte__toolbar" role="toolbar" aria-label="Formatting">
      <template v-for="(group, gi) in groups" :key="gi">
        <span v-if="gi" class="ds-rte__sep" aria-hidden="true" />
        <DsButton
          v-for="b in group"
          :key="b.icon"
          variant="tertiary"
          size="sm"
          icon-only
          :aria-label="b.label"
          :disabled="disabled"
          :force-state="b.active && !disabled ? 'hover' : undefined"
        >
          <DsIcon :name="b.icon" size="sm" />
        </DsButton>
      </template>
    </div>
    <div
      class="ds-rte__content"
      :style="{ minHeight: `${minRows * 20 + 16}px`, maxHeight: maxHeight ? `${maxHeight}px` : undefined }"
      :aria-readonly="readonly || undefined"
      :aria-disabled="disabled || undefined"
    >
      <p v-if="!text && !mention" class="ds-rte__placeholder">{{ placeholder }}</p>
      <template v-else>
        <p v-if="mention">Hi <span class="ds-rte__mention">@Priya Shah</span>, can you check the VPN logs for this user?</p>
        <p v-for="(t, i) in paragraphs" :key="i" v-html="t" />
      </template>
    </div>
    <div v-if="attachments.length || maxLength" class="ds-rte__footer">
      <div class="ds-rte__files">
        <span v-for="a in attachments" :key="a.name" class="ds-rte__file">
          <DsIcon name="paperclip" size="xs" />{{ a.name }}<span class="ds-rte__file-size">{{ a.size }}</span>
        </span>
      </div>
      <span v-if="maxLength" class="ds-rte__count" :class="used > maxLength && 'ds-rte__count--over'">{{ used.toLocaleString('en-US') }} / {{ maxLength.toLocaleString('en-US') }}</span>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import DsButton from './DsButton.vue'
import DsIcon from './DsIcon.vue'

defineOptions({ name: 'DsRichTextEditor' })
const props = defineProps({
  text: { type: String, default: '' },
  toolbar: { type: String, default: 'basic', validator: (v) => ['full', 'basic', 'none'].includes(v) },
  minRows: { type: Number, default: 5 },
  maxHeight: { type: Number, default: undefined },
  placeholder: { type: String, default: 'Describe the issue…' },
  disabled: { type: Boolean, default: false },
  readonly: { type: Boolean, default: false },
  invalid: { type: Boolean, default: false },
  mention: { type: Boolean, default: false },
  attachments: { type: Array, default: () => [] },
  maxLength: { type: Number, default: undefined },
  forceState: { type: String, default: undefined },
})

const BASIC = [
  [{ icon: 'bold', label: 'Bold', active: true }, { icon: 'italic', label: 'Italic' }, { icon: 'underline', label: 'Underline' }],
  [{ icon: 'list', label: 'Bulleted list' }, { icon: 'list-ordered', label: 'Numbered list' }],
  [{ icon: 'link', label: 'Insert link' }, { icon: 'paperclip', label: 'Attach file' }],
]
const FULL = [
  ...BASIC.slice(0, 2),
  [{ icon: 'quote', label: 'Quote' }, { icon: 'code', label: 'Code' }],
  [{ icon: 'link', label: 'Insert link' }, { icon: 'image', label: 'Insert image' }, { icon: 'paperclip', label: 'Attach file' }],
]
const groups = computed(() => (props.toolbar === 'full' ? FULL : BASIC))
const paragraphs = computed(() => (props.text ? props.text.split('\n\n') : []))
const used = computed(() => props.text.replace(/<[^>]+>/g, '').length + (props.mention ? 64 : 0))
</script>

<style>
.ds-rte {
  display: flex; flex-direction: column;
  border: 1px solid var(--border-color-input); border-radius: 4px;
  background: var(--page-background-color); color: var(--page-text-color);
  font-size: var(--ds-text-base); line-height: 20px;
  transition: border-color 0.15s, box-shadow 0.15s;
}
.ds-rte:hover:not(.ds-rte--disabled):not(.ds-rte--readonly) { border-color: var(--border-color-input-hover); }
.ds-rte:focus-within:not(.ds-rte--readonly),
.ds-rte--focus { border-color: var(--primary); box-shadow: 0 0 0 3px var(--primary-faded-bg); }
.ds-rte--invalid,
.ds-rte--invalid:hover:not(.ds-rte--disabled) { border-color: var(--secondary-red); }
.ds-rte--disabled { background: var(--bg-disabled); color: var(--button-disabled-text); }
.ds-rte--readonly { border-color: transparent; background: var(--neutral-lightest); }
.ds-rte__toolbar {
  display: flex; align-items: center; gap: 2px; flex-wrap: wrap;
  padding: 4px; border-bottom: 1px solid var(--border-color);
}
.ds-rte__sep { width: 1px; height: 16px; margin: 0 4px; background: var(--border-color); }
.ds-rte__content { padding: 8px 12px; overflow: auto; }
.ds-rte__content p { margin: 0 0 8px; }
.ds-rte__content p:last-child { margin-bottom: 0; }
.ds-rte__placeholder { color: var(--input-placeholder-color); }
.ds-rte__mention {
  display: inline-block; padding: 0 4px; border-radius: 4px;
  background: var(--blue-50); color: var(--blue-600); font-weight: 500;
}
.ds-rte__footer {
  display: flex; align-items: center; gap: 8px;
  padding: 6px 12px; border-top: 1px solid var(--border-color);
}
.ds-rte__files { flex: 1; min-width: 0; display: flex; flex-wrap: wrap; gap: 6px; }
.ds-rte__file {
  display: inline-flex; align-items: center; gap: 4px; height: 24px; padding: 0 8px;
  border: 1px solid var(--border-color); border-radius: 4px; font-size: var(--ds-text-small);
}
.ds-rte__file-size { color: var(--neutral-regular); }
.ds-rte__count { font-size: var(--ds-text-small); color: var(--neutral-regular); white-space: nowrap; }
.ds-rte__count--over { color: var(--secondary-red); }
</style>
