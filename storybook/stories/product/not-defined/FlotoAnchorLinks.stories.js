/**
 * <FlotoAnchorLinks>: used in the product but NOT DEFINED anywhere, so it renders nothing.
 * A typo for FlotoAnchorLink (362 uses): the rule name in the Discovery preference rule list should be a clickable link that opens the rule, but today nothing is shown.
 * Page built by ./_not-defined.js. Matched in the catalogue by its tag name: FlotoAnchorLinks
 */
import { h, resolveComponent } from 'vue'
import DsButton from '../../_proposed/DsButton.vue'
import { notDefinedStories } from './_not-defined'

const nd = notDefinedStories({
  tag: 'FlotoAnchorLinks',
  title: 'App Components/Not Defined in the Product/Anchor Links',
  intent: "A typo for FlotoAnchorLink (362 uses): the rule name in the Discovery preference rule list should be a clickable link that opens the rule, but today nothing is shown.",
  snippet: "<FlotoAnchorLinks @click=\"edit\">\n  {{ item.name }}\n</FlotoAnchorLinks>",
  where: "modules/asset-management/components/discovery-preference-rule/discovery-preference-rule-container.vue:57",
  args: { label: 'Laptops in Pune office' },
  argTypes: { label: { control: 'text', description: 'Slot text (item.name in the product).' } },
  attrs: (a) => ({}),
  closest: { name: 'FlotoAnchorLink', render: (a) => h(resolveComponent('FlotoAnchorLink'), null, { default: () => a.label }) },
  suggested: (a) => h(DsButton, { variant: 'link' }, () => a.label),
  
})

export default { ...nd.meta, title: 'App Components/Not Defined in the Product/Anchor Links' }
export const Playground = nd.Playground
export const InTheProduct = nd.InTheProduct
export const AllVariants = nd.AllVariants
