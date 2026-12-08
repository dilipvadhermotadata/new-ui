import { allVariants, usageOf } from '../../_shared/VariantSheet'
import { RecycleDemo } from './_scrollers'

/**
 * **Third-party** (vue-virtual-scroller), registered globally in `src/plugins.js`.
 * `RecycleScroller` renders only the rows in view and reuses them while scrolling,
 * so a tree with thousands of nodes stays fast. The product uses it in
 * `components/hierarchy/InfiniteTree.vue` (category, location and department
 * trees) with a fixed row height and `buffer="500"`.
 *
 * Not restyled by the design system: the rows inside it are product components.
 */
export default {
  title: 'App Components/Third-party/Recycle Scroller',
  component: RecycleDemo,
  argTypes: {
    count: { control: { type: 'number', min: 10, max: 20000, step: 10 }, description: 'Number of items (story only).' },
    itemSize: { control: { type: 'number', min: 24, max: 64 }, description: '`item-size`: fixed row height in px.' },
    buffer: { control: { type: 'number', min: 0, max: 2000, step: 100 }, description: '`buffer`: extra px rendered above and below.' },
  },
  args: { count: 5000, itemSize: 36, buffer: 500 },
}

export const Playground = {}

export const InTheProduct = {
  name: 'In the product (InfiniteTree)',
  args: { count: 20000, itemSize: 36, buffer: 500 },
}

const u = usageOf('RecycleScroller')
export const AllVariants = allVariants({
  component: RecycleDemo,
  name: 'RecycleScroller',
  intro: 'Third-party (vue-virtual-scroller). Only the rows in view are rendered.',
  sections: [
    {
      title: 'item-size',
      hint: 'fixed row height',
      items: [
        { label: '36 (tree rows)', props: { count: 2000, itemSize: 36 }, count: u.props?.itemSize?.['36'] ?? null },
        { label: 'dynamic (rowHeight)', props: { count: 2000, itemSize: 44 }, count: u.props?.itemSize?.['(dynamic)'] ?? null },
      ],
    },
  ],
})
