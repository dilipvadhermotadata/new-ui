/**
 * Small helpers for "All variants" sheets (see VariantSheet.js).
 *   box(240)            → wrap: give a sample a fixed width
 *   autoOpen('hover')   → wrap: open a tooltip/popover once mounted, so the
 *                         sheet shows the overlay itself (placements etc.)
 *   withTrigger(Comp, label) → a component that renders an overlay (MModal …)
 *                         with a small "open" button as its trigger
 */
import { h, ref, onMounted, defineComponent, resolveComponent } from 'vue'

/**
 * Playground area for overlays with a placement control: the trigger sits in the
 * middle with room on every side, so each placement opens where it says.
 */
export const PLAYGROUND_STAGE = 'display:flex;align-items:center;justify-content:center;min-height:340px;padding:24px'

export const box = (width, extra = '') => (el) => h('div', { style: `width:${width}px;${extra}` }, [el])

const AutoOpen = defineComponent({
  props: { mode: { type: String, default: 'hover' }, delay: { type: Number, default: 400 } },
  setup(props, { slots }) {
    const root = ref()
    onMounted(() => {
      setTimeout(() => {
        const t = root.value?.querySelector('button, [tabindex], span, div') || root.value?.firstElementChild
        if (!t) return
        if (props.mode === 'click') t.click()
        else {
          t.dispatchEvent(new MouseEvent('mouseenter', { bubbles: true }))
          t.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }))
        }
      }, props.delay)
    })
    return () => h('div', { ref: root, style: 'display:inline-block' }, slots.default?.())
  },
})

/** Wrap that opens the overlay after mount. Spacing keeps neighbours readable. */
export const autoOpen = (mode = 'hover', pad = '40px 56px') => (el) =>
  h('div', { style: `padding:${pad}` }, [h(AutoOpen, { mode }, () => el)])

/** Overlay component with a small trigger button, for sheets of modals/drawers. */
export const withTrigger = (Comp, label = 'Open', body = 'Content') =>
  defineComponent({
    inheritAttrs: false,
    setup(_, { attrs }) {
      return () =>
        h(Comp, attrs, {
          trigger: ({ open }) => h(resolveComponent('MButton'), { variant: 'default', size: 'small', onClick: open }, () => label),
          default: () => body,
        })
    },
  })
