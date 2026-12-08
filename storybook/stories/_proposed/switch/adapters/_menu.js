// Suggested rendering of <MMenu> / <MMenuItem> / <MSubMenu> / <MMenuDivider>,
// with the DsMenu look. Item content (links, icons, click handlers written by the
// product) is kept as-is; only the frame changes. Menu → item state goes through
// provide/inject, like Ant's menu.
import { h, defineComponent, provide, inject, ref, computed } from 'vue'
import '../../DsMenu.vue' // the .ds-menu styles
import DsIcon from '../../DsIcon.vue'
import { call } from './_vnodes'

const KEY = Symbol('ds-menu')
const arr = (v) => (v == null ? [] : Array.isArray(v) ? v : [v])

export const MenuS = defineComponent({
  name: 'MMenuSuggested',
  props: { p: Object, slots: Object },
  setup(props) {
    const local = ref(arr(props.p.selectedKeys ?? props.p.defaultSelectedKeys).map(String))
    const selected = computed(() => (props.p.selectedKeys !== undefined ? arr(props.p.selectedKeys).map(String) : local.value))
    provide(KEY, {
      mode: computed(() => props.p.mode),
      selected,
      select(key, item, domEvent) {
        const { p } = props
        if (p.selectable !== false) {
          local.value = [String(key)]
          call(p['onUpdate:selectedKeys'], [key])
          call(p.onSelect, { key, keyPath: [key], item, selectedKeys: [key], domEvent })
        }
        call(p.onClick, { key, keyPath: [key], item, domEvent })
      },
    })
    return () => {
      const { p, slots } = props
      const mode = p.mode === 'horizontal' ? 'horizontal' : p.mode === 'inline' ? 'nav' : null
      return h('div', { role: 'menu', class: ['ds-menu', mode && `ds-menu--${mode}`, p.class], style: p.style }, slots.default?.())
    }
  },
})

export const MenuItemS = defineComponent({
  name: 'MMenuItemSuggested',
  props: { p: Object, slots: Object, itemKey: null },
  setup(props) {
    const menu = inject(KEY, null)
    return () => {
      const { p, slots, itemKey } = props
      const disabled = p.disabled === '' || p.disabled === true
      const active = menu && itemKey != null && menu.selected.value.includes(String(itemKey))
      const danger = p.danger === '' || p.danger === true
      const onClick = (e) => {
        if (disabled) return
        call(p.onClick, { key: itemKey, domEvent: e })
        menu?.select(itemKey, null, e)
      }
      return h(
        'div',
        {
          role: 'menuitem',
          tabindex: disabled ? -1 : 0,
          'aria-disabled': disabled || undefined,
          class: ['ds-menu__item', active && 'ds-menu__item--active', danger && 'ds-menu__item--danger', disabled && 'ds-menu__item--disabled', p.class],
          style: p.style,
          onClick,
          onKeydown: (e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onClick(e)),
        },
        [
          slots.icon ? h('span', { class: 'ds-menu__icon' }, slots.icon()) : p.icon && typeof p.icon !== 'string' ? h('span', { class: 'ds-menu__icon' }, [p.icon]) : null,
          h('span', { class: 'ds-menu__content' }, slots.default?.() ?? p.title),
        ]
      )
    }
  },
})

export const SubMenuS = defineComponent({
  name: 'MSubMenuSuggested',
  props: { p: Object, slots: Object },
  setup(props) {
    const menu = inject(KEY, null)
    const horizontal = computed(() => menu?.mode.value === 'horizontal')
    // Like Ant: mode="inline" expands in place (open by default); horizontal opens a
    // panel below; vertical (the default) opens a panel to the right.
    const flyout = computed(() => !!menu && menu.mode.value !== 'inline')
    const open = ref(!flyout.value)
    return () => {
      const { p, slots } = props
      const title = slots.title ? slots.title() : p.title
      const toggle = () => (open.value = !open.value)
      const head = h('div', {
        role: 'menuitem', tabindex: 0, 'aria-expanded': open.value, 'aria-haspopup': horizontal.value || undefined,
        class: 'ds-menu__item ds-menu__sub-title',
        onClick: toggle,
        onKeydown: (e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), toggle()),
      }, [
        slots.icon ? h('span', { class: 'ds-menu__icon' }, slots.icon()) : null,
        h('span', { class: 'ds-menu__content' }, title),
        // Horizontal titles bring their own chevron in the product; vertical ones get one here.
        horizontal.value ? null : h('span', { class: 'ds-menu__chev' }, [h(DsIcon, { name: flyout.value || !open.value ? 'chevron-right' : 'chevron-down', size: 'xs' })]),
      ])
      if (flyout.value) {
        const at = horizontal.value ? 'top:100%;left:0;margin-top:4px' : 'top:-5px;left:100%;margin-left:4px'
        return h('div', { class: ['ds-menu__sub', p.class], style: 'position:relative', onMouseenter: () => (open.value = true), onMouseleave: () => (open.value = false) }, [
          head,
          open.value ? h('div', { class: 'ds-menu', role: 'menu', style: `position:absolute;${at};z-index:20;min-width:180px` }, slots.default?.()) : null,
        ])
      }
      return h('div', { class: ['ds-menu__sub', p.class], role: 'group' }, [
        head,
        open.value ? h('div', { class: 'ds-menu__sub-items' }, slots.default?.()) : null,
      ])
    }
  },
})
