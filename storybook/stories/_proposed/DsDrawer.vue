<!--
  Proposed Drawer ("Suggested" mode). Not used by the product yet.

  title      required
  subtitle   optional second line (record id, status)
  size       sm 480px | md 720px | lg 960px              (default: md)
             replaces the 20 different % widths used today; on small screens
             every size becomes full width
  open       v-model:open; opens from the right; Esc and close button close it
  slots      default (scrolling body), #footer (sticky: primary first, then Cancel),
             #headerActions (icon buttons left of close)

  Storybook: `inline` renders it inside a framed page, scaled to fit the sheet.
-->
<template>
  <div class="ds-drawer-stage" :class="inline && 'ds-drawer-stage--inline'" :style="inline ? { '--ds-stage-w': `${frame}px` } : null">
    <aside class="ds-drawer" :class="`ds-drawer--${size}`" role="dialog" aria-modal="true" :aria-labelledby="id">
      <header class="ds-drawer__head">
        <div class="ds-drawer__titles">
          <h2 :id="id" class="ds-drawer__title">{{ title }}</h2>
          <div v-if="subtitle" class="ds-drawer__subtitle">{{ subtitle }}</div>
        </div>
        <slot name="headerActions" />
        <button type="button" class="ds-drawer__close" aria-label="Close" @click="$emit('update:open', false)"><MIcon name="x" aria-hidden="true" /></button>
      </header>
      <div class="ds-drawer__body"><slot /></div>
      <footer v-if="$slots.footer" class="ds-drawer__foot"><slot name="footer" /></footer>
    </aside>
  </div>
</template>

<script setup>
defineOptions({ name: 'DsDrawer' })
defineProps({
  title: { type: String, required: true },
  subtitle: { type: String, default: '' },
  size: { type: String, default: 'md', validator: (v) => ['sm', 'md', 'lg'].includes(v) },
  inline: { type: Boolean, default: true },
  /** Storybook only: width of the framed "page" behind the drawer. */
  frame: { type: Number, default: 1100 },
})
defineEmits(['update:open'])
const id = `ds-drawer-${Math.random().toString(36).slice(2, 8)}`
</script>

<style>
.ds-drawer-stage { position: fixed; inset: 0; z-index: 1000; display: flex; justify-content: flex-end; background: var(--modal-backdrop-dim); }
.ds-drawer-stage--inline { position: relative; inset: auto; z-index: auto; width: var(--ds-stage-w); max-width: 100%; height: 420px; border-radius: 8px; overflow: hidden; }
.ds-drawer {
  display: flex;
  flex-direction: column;
  height: 100%;
  max-width: 100%;
  color: var(--page-text-color);
  background: var(--drawer-background-color);
  box-shadow: 0 8px 24px rgb(0 0 0 / 0.16);
  font-size: 14px;
  line-height: 20px;
}
.ds-drawer--sm { width: 480px; }
.ds-drawer--md { width: 720px; }
.ds-drawer--lg { width: 960px; }
.ds-drawer__head { display: flex; align-items: center; gap: 8px; padding: 14px 12px 14px 20px; border-bottom: 1px solid var(--border-color); }
.ds-drawer__titles { flex: 1; min-width: 0; }
.ds-drawer__title { margin: 0; font-size: 16px; font-weight: 600; line-height: 24px; color: var(--page-text-color); }
.ds-drawer__subtitle { font-size: 12px; color: var(--neutral-regular); }
.ds-drawer__close { display: inline-flex; align-items: center; justify-content: center; width: 32px; height: 32px; border: 0; border-radius: 4px; background: transparent; color: var(--neutral-regular); cursor: pointer; flex: none; }
.ds-drawer__close:hover { background: var(--neutral-lightest); color: var(--page-text-color); }
.ds-drawer__close:focus-visible { outline: 2px solid var(--primary); outline-offset: 1px; }
.ds-drawer__body { flex: 1; overflow: auto; padding: 20px; }
.ds-drawer__foot { display: flex; justify-content: flex-end; gap: 8px; padding: 12px 20px; border-top: 1px solid var(--border-color); background: var(--drawer-background-color); }
@media (max-width: 760px) { .ds-drawer { width: 100%; } }
</style>
