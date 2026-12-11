<!--
  Proposed AppShell ("Suggested" mode). The frame every page sits in:
  top bar, left navigation, scrolling content with a sticky toolbar.
  Replaces MLayout, MLayoutContent, MLayoutSider, MAffix and FlotoNavList.

  nav         [{ group?, items: [{ icon, label, active?, count? }] }]
  collapsed   left nav as 56px icon rail (labels become tooltips)
  product     name in the top bar                          (default: 'ServiceOps')
  height      frame height in px (Storybook mock)          (default: 460)
  slots       #header (PageHeader, scrolls away), #toolbar (sticky under it),
              default (page content)

  Sizes: top bar 48px, nav 224px / 56px collapsed, content padding 24px.
-->
<template>
  <div class="ds-shell" :style="{ height: `${height}px` }">
    <header class="ds-shell__top">
      <span class="ds-shell__brand"><span class="ds-shell__logo" aria-hidden="true" />{{ product }}</span>
      <div class="ds-shell__search"><DsSearchField size="sm" placeholder="Search requests, assets, articles" shortcut="Ctrl K" /></div>
      <span class="ds-shell__spacer" />
      <DsButton variant="tertiary" icon-only aria-label="Notifications"><DsIcon name="bell" /></DsButton>
      <DsButton variant="tertiary" icon-only aria-label="Settings"><DsIcon name="cog" /></DsButton>
      <DsAvatar name="Priya Shah" size="sm" status="online" />
    </header>
    <div class="ds-shell__body">
      <nav class="ds-shell__nav" :class="collapsed && 'ds-shell__nav--collapsed'" aria-label="Main">
        <template v-for="(g, gi) in nav" :key="gi">
          <div v-if="g.group && !collapsed" class="ds-shell__group">{{ g.group }}</div>
          <div v-else-if="g.group" class="ds-shell__group-rule" role="separator" />
          <a
            v-for="it in g.items"
            :key="it.label"
            href="#"
            class="ds-shell__item"
            :class="it.active && 'ds-shell__item--active'"
            :aria-current="it.active ? 'page' : undefined"
            :title="collapsed ? it.label : undefined"
            @click.prevent
          >
            <DsIcon :name="it.icon" />
            <span v-if="!collapsed" class="ds-shell__label">{{ it.label }}</span>
            <span v-if="!collapsed && it.count" class="ds-shell__count">{{ it.count }}</span>
          </a>
        </template>
        <span class="ds-shell__spacer" />
        <button type="button" class="ds-shell__item ds-shell__collapse" :aria-label="collapsed ? 'Expand navigation' : 'Collapse navigation'">
          <DsIcon :name="collapsed ? 'chevron-right' : 'chevron-left'" />
          <span v-if="!collapsed" class="ds-shell__label">Collapse</span>
        </button>
      </nav>
      <main class="ds-shell__main">
        <div v-if="$slots.header" class="ds-shell__header"><slot name="header" /></div>
        <div v-if="$slots.toolbar" class="ds-shell__toolbar"><slot name="toolbar" /></div>
        <div class="ds-shell__content"><slot /></div>
      </main>
    </div>
  </div>
</template>

<script setup>
import DsButton from './DsButton.vue'
import DsIcon from './DsIcon.vue'
import DsAvatar from './DsAvatar.vue'
import DsSearchField from './DsSearchField.vue'
defineOptions({ name: 'DsAppShell' })
defineProps({
  nav: { type: Array, default: () => [] },
  collapsed: { type: Boolean, default: false },
  product: { type: String, default: 'ServiceOps' },
  height: { type: Number, default: 460 },
})
</script>

<style>
.ds-shell {
  display: flex; flex-direction: column; width: 100%; overflow: hidden;
  border: 1px solid var(--border-color); border-radius: 8px; background: var(--page-background-color);
  font-size: var(--ds-text-base); color: var(--page-text-color);
}
.ds-shell__top {
  flex: none; display: flex; align-items: center; gap: 8px; height: 48px; padding: 0 12px 0 16px;
  border-bottom: 1px solid var(--border-color); background: var(--page-background-color);
}
.ds-shell__brand { display: inline-flex; align-items: center; gap: 8px; font-weight: 600; width: 196px; }
.ds-shell__logo { width: 20px; height: 20px; border-radius: 4px; background: var(--primary); }
.ds-shell__search { width: 320px; }
.ds-shell__spacer { flex: 1; }
.ds-shell__body { flex: 1; display: flex; min-height: 0; }
.ds-shell__nav {
  flex: none; width: 224px; display: flex; flex-direction: column; gap: 2px; padding: 12px 8px;
  border-right: 1px solid var(--border-color); background: var(--nav-panel-bg); box-sizing: border-box; overflow: auto;
}
.ds-shell__nav--collapsed { width: 56px; align-items: center; }
.ds-shell__group { padding: 12px 8px 4px; font-size: var(--ds-text-caption); font-weight: 600; text-transform: uppercase; letter-spacing: 0.04em; color: var(--neutral-regular); }
.ds-shell__group:first-child { padding-top: 0; }
.ds-shell__group-rule { width: 24px; height: 1px; background: var(--border-color); margin: 8px 0; }
.ds-shell__item {
  display: flex; align-items: center; gap: 10px; height: 32px; padding: 0 8px; border-radius: 4px; box-sizing: border-box;
  color: var(--page-text-color); text-decoration: none; border: 0; background: transparent; font: inherit; cursor: pointer; width: 100%;
}
.ds-shell__nav--collapsed .ds-shell__item { width: 36px; justify-content: center; padding: 0; }
.ds-shell__item:hover { background: var(--ds-state-hover); }
.ds-shell__item:focus-visible { outline: 2px solid var(--primary); outline-offset: -2px; }
.ds-shell__item--active { background: var(--ds-state-selected); color: var(--primary); font-weight: 500; }
.ds-shell__item .ds-icon, .ds-shell__item svg { color: var(--neutral-regular); }
.ds-shell__item--active .ds-icon, .ds-shell__item--active svg { color: var(--primary); }
.ds-shell__label { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; text-align: left; }
.ds-shell__count { font-size: var(--ds-text-small); color: var(--neutral-regular); }
.ds-shell__collapse { color: var(--neutral-regular); }
.ds-shell__main { flex: 1; min-width: 0; display: flex; flex-direction: column; overflow: auto; }
.ds-shell__toolbar { position: sticky; top: 0; z-index: 2; padding: 8px 24px; border-bottom: 1px solid var(--border-color); background: var(--page-background-color); }
.ds-shell__header { padding: 16px 24px 8px; }
.ds-shell__header + .ds-shell__toolbar { border-top: 0; }
.ds-shell__content { padding: 16px 24px 24px; }
.ds-shell__header ~ .ds-shell__content { padding-top: 12px; }
</style>
