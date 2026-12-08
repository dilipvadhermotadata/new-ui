import { allVariants, usageOf } from '../../_shared/VariantSheet'
import { DynamicDemo } from './_scrollers'

/**
 * **Third-party** (vue-virtual-scroller), registered globally in `src/plugins.js`.
 * `DynamicScrollerItem` wraps each row inside a `DynamicScroller` and re-measures
 * it when its `size-dependencies` change (here: the name and the optional
 * department line). The product passes `:item`, `:active` and
 * `:size-dependencies="[item.text || item.name || item.label]"`.
 *
 * Not restyled by the design system: the rows inside it are product components.
 */
export default {
  title: 'App Components/Third-party/Dynamic Scroller Item',
  component: DynamicDemo,
  argTypes: {
    count: { control: { type: 'number', min: 10, max: 5000, step: 10 }, description: 'Number of items (story only).' },
    minItemSize: { control: { type: 'number', min: 24, max: 80 } },
  },
  args: { count: 500, minItemSize: 54 },
}

export const Playground = {}

const u = usageOf('DynamicScrollerItem')
export const AllVariants = allVariants({
  component: DynamicDemo,
  name: 'DynamicScrollerItem',
  intro: 'Third-party (vue-virtual-scroller). One measured row inside a DynamicScroller.',
  sections: [
    {
      title: 'rows with different heights',
      hint: 'one line, two lines, three lines',
      items: [{ label: 'size-dependencies: name, department', props: { count: 300, minItemSize: 54 }, count: u.uses || null }],
    },
  ],
})
