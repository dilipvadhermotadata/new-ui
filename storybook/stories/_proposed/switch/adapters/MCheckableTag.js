// <MCheckableTag> → a Badge that toggles. Checked keeps the product's dark fill;
// unchecked is the outlined tag. A real button, so it works with the keyboard.
import { h } from 'vue'

export default (p, slots, { bool }) => {
  const checked = p.checked === undefined ? true : bool(p.checked)
  const disabled = bool(p.disabled) || /\bdisabled\b/.test(String(p.class || ''))
  return h(
    'button',
    {
      type: 'button',
      class: ['ds-badge', 'ds-badge--md', checked ? 'ds-badge--neutral ds-badge--solid ds-badge--checked' : 'ds-badge--neutral ds-badge--outline', p.class],
      style: [checked ? 'background:var(--primary);color:var(--primary-button-text, #fff)' : 'color:var(--page-text-color);border-color:var(--border-color-input)', p.style],
      'aria-pressed': String(checked),
      disabled,
      onClick: () => {
        p['onUpdate:checked']?.(!checked)
        p.onChange?.(!checked)
      },
    },
    [h('span', { class: 'ds-badge__label' }, slots.default?.())]
  )
}
