import { allVariants, usageOf } from '../../_shared/VariantSheet'
import { DynamicDemo } from './_scrollers'

/**
 * **Third-party** (vue-virtual-scroller), registered globally in `src/plugins.js`.
 * `DynamicScroller` is the virtual list for rows of different heights: each row
 * is a `DynamicScrollerItem` that measures itself. The product uses it in large
 * pickers, e.g. `data-picker/option-picker/requester-email-selector.vue`, with
 * `min-item-size="54"`, `key-field="key"` and `:emit-update="false"`.
 *
 * Not restyled by the design system: the rows inside it are product components.
 */
export default {
  title: 'App Components/Third-party/Dynamic Scroller',
  component: DynamicDemo,
  argTypes: {
    count: { control: { type: 'number', min: 10, max: 20000, step: 10 }, description: 'Number of items (story only).' },
    minItemSize: { control: { type: 'number', min: 24, max: 80 }, description: '`min-item-size`: estimate before a row is measured.' },
  },
  args: { count: 2000, minItemSize: 54 },
}

export const Playground = {}

export const InTheProduct = {
  name: 'In the product (requester picker)',
  args: { count: 10000, minItemSize: 54 },
}

const u = usageOf('DynamicScroller')
export const AllVariants = allVariants({
  component: DynamicDemo,
  name: 'DynamicScroller',
  intro: 'Third-party (vue-virtual-scroller). Rows measure their own height.',
  sections: [
    {
      title: 'min-item-size',
      items: [
        { label: '54 (pickers)', props: { count: 1000, minItemSize: 54 }, count: u.props?.minItemSize?.['54'] ?? null },
        { label: '34 (compact lists)', props: { count: 1000, minItemSize: 34 }, count: u.props?.minItemSize?.['34'] ?? null },
      ],
    },
  ],
})
