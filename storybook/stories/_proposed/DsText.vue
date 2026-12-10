<!--
  Text: the atom for every piece of text in the suggested components (titles, body, help,
  meta). Other components use it, or the same tokens (tokens.css), never their own font sizes.

  variant  caption 11 | small 12 | body 13 | base 14 | title 15 | heading 16 | page 18 | display 22   (default: body)
           title, heading, page and display are semibold by default
  weight   regular | medium | semibold          (default: from the variant)
  tone     default | secondary | primary | success | warning | danger | inherit   (default: default)
  as       HTML tag (span, p, h2 …)             (default: span; headings should pass h2–h4)
  truncate one line with an ellipsis
-->
<template>
  <component :is="as" class="ds-text" :class="[`ds-text--${variant}`, weight && `ds-text--w-${weight}`, `ds-text--${tone}`, truncate && 'ds-text--truncate']">
    <slot />
  </component>
</template>

<script setup>
import './tokens.css'
defineOptions({ name: 'DsText' })
defineProps({
  variant: { type: String, default: 'body', validator: (v) => ['caption', 'small', 'body', 'base', 'title', 'heading', 'page', 'display'].includes(v) },
  weight: { type: String, default: undefined, validator: (v) => ['regular', 'medium', 'semibold'].includes(v) },
  tone: { type: String, default: 'default', validator: (v) => ['default', 'secondary', 'primary', 'success', 'warning', 'danger', 'inherit'].includes(v) },
  as: { type: String, default: 'span' },
  truncate: { type: Boolean, default: false },
})
</script>

<style>
.ds-text { margin: 0; font-weight: var(--ds-weight-regular); }
.ds-text--caption { font-size: var(--ds-text-caption); line-height: var(--ds-text-caption-lh); }
.ds-text--small { font-size: var(--ds-text-small); line-height: var(--ds-text-small-lh); }
.ds-text--body { font-size: var(--ds-text-body); line-height: var(--ds-text-body-lh); }
.ds-text--base { font-size: var(--ds-text-base); line-height: var(--ds-text-base-lh); }
.ds-text--title { font-size: var(--ds-text-title); line-height: var(--ds-text-title-lh); font-weight: var(--ds-weight-semibold); }
.ds-text--heading { font-size: var(--ds-text-heading); line-height: var(--ds-text-heading-lh); font-weight: var(--ds-weight-semibold); }
.ds-text--page { font-size: var(--ds-text-page); line-height: var(--ds-text-page-lh); font-weight: var(--ds-weight-semibold); }
.ds-text--display { font-size: var(--ds-text-display); line-height: var(--ds-text-display-lh); font-weight: var(--ds-weight-semibold); }
.ds-text.ds-text--w-regular { font-weight: var(--ds-weight-regular); }
.ds-text.ds-text--w-medium { font-weight: var(--ds-weight-medium); }
.ds-text.ds-text--w-semibold { font-weight: var(--ds-weight-semibold); }
.ds-text--default { color: var(--page-text-color); }
.ds-text--secondary { color: var(--neutral-regular); }
.ds-text--primary { color: var(--primary); }
.ds-text--success { color: var(--secondary-green); }
.ds-text--warning { color: var(--secondary-orange); }
.ds-text--danger { color: var(--secondary-red); }
.ds-text--inherit { color: inherit; }
.ds-text--truncate { display: block; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; min-width: 0; }
</style>
