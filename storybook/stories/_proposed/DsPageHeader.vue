<!--
  Proposed Page header ("Suggested" mode). The top of every page and detail view.

  title         page title (h1)
  breadcrumb    [{ label, href }]: shown above the title; last item is the parent
  back          href of the parent: shows a back button left of the title
                (use breadcrumb OR back, not both)
  description   one line under the title
  divider       bottom border (default: true; off when #tabs is used)
  slots         #meta (badges after the title), #actions (right), #tabs (below)
-->
<template>
  <header class="ds-ph" :class="[divider && !$slots.tabs && 'ds-ph--divider', $slots.tabs && 'ds-ph--tabs']">
    <nav v-if="breadcrumb?.length" class="ds-ph__crumbs" aria-label="Breadcrumb">
      <ol>
        <li v-for="(c, i) in breadcrumb" :key="i">
          <a :href="c.href || '#'">{{ c.label }}</a>
          <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true"><path d="M6 4l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" /></svg>
        </li>
      </ol>
    </nav>
    <div class="ds-ph__row">
      <a v-if="back" :href="back" class="ds-ph__back" aria-label="Back">
        <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M10 3.5L5.5 8l4.5 4.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" /></svg>
      </a>
      <div class="ds-ph__main">
        <div class="ds-ph__titlerow">
          <h1 class="ds-ph__title">{{ title }}</h1>
          <slot name="meta" />
        </div>
        <p v-if="description" class="ds-ph__desc">{{ description }}</p>
      </div>
      <div v-if="$slots.actions" class="ds-ph__actions"><slot name="actions" /></div>
    </div>
    <div v-if="$slots.tabs" class="ds-ph__tabs"><slot name="tabs" /></div>
  </header>
</template>

<script setup>
defineOptions({ name: 'DsPageHeader' })
defineProps({
  title: { type: String, required: true },
  breadcrumb: { type: Array, default: undefined },
  back: { type: String, default: undefined },
  description: { type: String, default: undefined },
  divider: { type: Boolean, default: true },
})
</script>

<style>
.ds-ph { width: 100%; padding: 16px 24px 0; background: var(--page-background-color); color: var(--page-text-color); }
.ds-ph--divider { padding-bottom: 16px; border-bottom: 1px solid var(--border-color); }
.ds-ph__crumbs ol { display: flex; flex-wrap: wrap; gap: 4px; margin: 0 0 6px; padding: 0; list-style: none; font-size: var(--ds-text-small); }
.ds-ph__crumbs li { display: inline-flex; align-items: center; gap: 4px; color: var(--neutral-regular); }
.ds-ph__crumbs a { color: var(--neutral-regular); text-decoration: none; }
.ds-ph__crumbs a:hover { color: var(--primary); text-decoration: underline; }
.ds-ph__row { display: flex; align-items: flex-start; gap: 12px; }
.ds-ph__back {
  display: inline-flex; align-items: center; justify-content: center; flex: none;
  width: 32px; height: 32px; border-radius: 4px; color: var(--neutral-regular);
}
.ds-ph__back:hover { background: var(--neutral-lightest); color: var(--page-text-color); }
.ds-ph__back:focus-visible { outline: 2px solid var(--primary); outline-offset: 2px; }
.ds-ph__main { flex: 1; min-width: 0; }
.ds-ph__titlerow { display: flex; align-items: center; gap: 8px; min-height: 32px; }
.ds-ph__title { margin: 0; font-size: var(--ds-text-page); font-weight: var(--ds-weight-semibold); line-height: var(--ds-text-page-lh); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ds-ph__desc { margin: 2px 0 0; font-size: var(--ds-text-body); color: var(--neutral-regular); }
.ds-ph__actions { display: flex; align-items: center; gap: 8px; flex: none; }
.ds-ph__tabs { margin-top: 8px; }
</style>
