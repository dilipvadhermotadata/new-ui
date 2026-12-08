// <MDropdown> → the product's own dropdown (positioning, open/close, trigger
// modes stay the same) with the suggested trigger button and menu panel.
// MDropdown imports MButton / MMenu locally, so its built-in trigger and options
// menu are replaced here; slots passed by the caller already use the switched
// MMenu / MMenuItem / MButton.
import { h } from 'vue'
import DsButton from '../../DsButton.vue'
import DsIcon from '../../DsIcon.vue'
import { MenuS, MenuItemS } from './_menu'

const VARIANT = { primary: 'primary', default: 'secondary', outline: 'secondary', transparent: 'tertiary', text: 'tertiary', link: 'link' }

export default (p, slots, { Orig }) => {
  let hide = () => {}
  const trigger = (scope = {}) => {
    hide = scope.hide || hide
    return slots.trigger
      ? slots.trigger(scope)
      : h(DsButton, { variant: VARIANT[p.variant || 'primary'] || 'secondary' }, {
          default: () => p.triggerText || 'Dropdown Menu',
          trailing: () => h(DsIcon, { name: 'chevron-down', size: 'xs' }),
        })
  }
  const options = p.options || []
  // Ant closes the dropdown when an item of its overlay menu is clicked; do the same here.
  const closeOnItem = (e) => {
    const item = e.target.closest?.('.ds-menu__item')
    if (item && !item.classList.contains('ds-menu__sub-title') && !item.classList.contains('non-selectable') && !item.classList.contains('ds-menu__item--disabled')) hide()
  }
  const menu = slots.menu
    ? () => h('div', { onClick: closeOnItem }, slots.menu())
    : () => {
        const selected = p.value == null ? undefined : (Array.isArray(p.value) ? p.value : [typeof p.value === 'string' ? p.value : p.value.key])
        return h(MenuS, { p: { selectedKeys: selected, selectable: false }, slots: {
          default: () => [
            slots['before-content'] ? h(MenuItemS, { p: { class: 'non-selectable' }, slots: { default: slots['before-content'] } }) : null,
            ...(slots['menu-content']
              ? [slots['menu-content']()]
              : options.map((o) =>
                  h(MenuItemS, {
                    key: o.key ?? o,
                    itemKey: o.key ?? o,
                    p: { onClick: () => { call(p.onChange, o); hide() } },
                    slots: { default: () => (slots['menu-item'] ? slots['menu-item']({ hide, item: o, selectItem: (x) => { call(p.onChange, x); hide() } }) : o.text || o) },
                  })
                )),
            slots['after-content'] ? h(MenuItemS, { p: { class: 'non-selectable' }, slots: { default: slots['after-content'] } }) : null,
          ],
        } })
      }
  return h(Orig, { ...p }, { ...slots, trigger, menu })
}
