/**
 * <MLoader>: used in the product but NOT DEFINED anywhere, so it renders nothing.
 * A loading spinner was meant here (the UI library has no Loader). FlotoContentLoader is the product loader.
 * Page built by ./_not-defined.js. Matched in the catalogue by its tag name: MLoader
 */
import { h, resolveComponent } from 'vue'
import DsSpinner from '../../_proposed/DsSpinner.vue'
import { notDefinedStories } from './_not-defined'

const nd = notDefinedStories({
  tag: 'MLoader',
  title: 'App Components/Not Defined in the Product/Loader',
  intent: "A loading spinner was meant here (the UI library has no Loader). FlotoContentLoader is the product loader.",
  snippet: "<MLoader size=\"large\" />",
  where: "modules/digital-signature/views/template-builder.vue:12",
  args: { size: 'large' },
  argTypes: { size: { control: 'inline-radio', options: [undefined, 'large'], description: 'As written in the product.' } },
  
  closest: { name: 'FlotoContentLoader', render: () => h(resolveComponent('FlotoContentLoader'), { loading: true, height: 120 }) },
  suggested: (a) => h(DsSpinner, { size: a.size === 'large' ? 'lg' : 'md', showLabel: true }),
  
})

export default { ...nd.meta, title: 'App Components/Not Defined in the Product/Loader' }
export const Playground = nd.Playground
export const InTheProduct = nd.InTheProduct
export const AllVariants = nd.AllVariants
