<!--
  Proposed Link ("Suggested" mode). Navigation, not actions: anything that
  changes data is a Button.

  href | to     URL or router location (to renders <router-link> in the app)
  variant       inline (inside text, underlined) | standalone (on its own, underline on hover) | subtle (neutral colour, metadata)
  external      opens in a new tab: adds the icon and rel="noopener noreferrer"
  download      file name: adds the download icon
  disabled      rendered as text with aria-disabled
-->
<template>
  <a
    class="ds-link"
    :class="[`ds-link--${variant}`, disabled && 'ds-link--disabled']"
    :href="disabled ? undefined : href"
    :target="external ? '_blank' : undefined"
    :rel="external ? 'noopener noreferrer' : undefined"
    :download="download || undefined"
    :aria-disabled="disabled || undefined"
    :data-state="forceState"
  >
    <DsIcon v-if="download" name="download" size="xs" class="ds-link__icon" />
    <slot />
    <DsIcon v-if="external" name="external-link" size="xs" class="ds-link__icon" label="opens in a new tab" />
  </a>
</template>

<script setup>
import DsIcon from './DsIcon.vue'
defineOptions({ name: 'DsLink' })
defineProps({
  href: { type: String, default: '#' },
  variant: { type: String, default: 'standalone', validator: (v) => ['inline', 'standalone', 'subtle'].includes(v) },
  external: { type: Boolean, default: false },
  download: { type: String, default: undefined },
  disabled: { type: Boolean, default: false },
  /** Storybook only: 'hover' | 'focus' */
  forceState: { type: String, default: undefined },
})
</script>

<style>
.ds-link {
  display: inline-flex; align-items: center; gap: 4px;
  color: var(--page-link-color); text-decoration: none; cursor: pointer;
  text-underline-offset: 2px; border-radius: 2px;
}
.ds-link:visited { color: var(--page-link-color); }
.ds-link--inline { display: inline; text-decoration: underline; text-decoration-color: color-mix(in srgb, currentColor 40%, transparent); }
.ds-link--subtle, .ds-link--subtle:visited { color: var(--neutral-regular); }
.ds-link:hover, .ds-link[data-state='hover'] { text-decoration: underline; text-decoration-color: currentColor; }
.ds-link--subtle:hover, .ds-link--subtle[data-state='hover'] { color: var(--page-text-color); }
.ds-link:focus-visible, .ds-link[data-state='focus'] { outline: 2px solid var(--primary); outline-offset: 2px; }
.ds-link--disabled, .ds-link--disabled:hover { color: var(--neutral-regular); opacity: .55; text-decoration: none; cursor: not-allowed; }
.ds-link--inline .ds-link__icon { margin-left: 2px; vertical-align: -1px; }
</style>
