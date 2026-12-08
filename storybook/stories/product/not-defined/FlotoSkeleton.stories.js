/**
 * <FlotoSkeleton>: used in the product but NOT DEFINED anywhere, so it renders nothing.
 * A row skeleton was meant here while project tasks load. FlotoListSkeleton is the product list skeleton.
 * Page built by ./_not-defined.js. Matched in the catalogue by its tag name: FlotoSkeleton
 */
import { h, resolveComponent } from 'vue'
import DsSkeleton from '../../_proposed/DsSkeleton.vue'
import { notDefinedStories } from './_not-defined'

const nd = notDefinedStories({
  tag: 'FlotoSkeleton',
  title: 'App Components/Not Defined in the Product/Skeleton',
  intent: "A row skeleton was meant here while project tasks load. FlotoListSkeleton is the product list skeleton.",
  snippet: "<FlotoSkeleton :rows=\"6\" />",
  where: "modules/project/components/project-task/project-task-container.vue:77",
  args: { rows: 6 },
  argTypes: { rows: { control: { type: 'number', min: 1, max: 12 } } },
  
  closest: { name: 'FlotoListSkeleton', render: (a) => h(resolveComponent('FlotoListSkeleton'), { rows: a.rows }) },
  suggested: (a) => h(DsSkeleton, { preset: 'list', rows: a.rows }),
  
})

export default { ...nd.meta, title: 'App Components/Not Defined in the Product/Skeleton' }
export const Playground = nd.Playground
export const InTheProduct = nd.InTheProduct
export const AllVariants = nd.AllVariants
