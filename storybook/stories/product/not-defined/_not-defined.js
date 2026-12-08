/**
 * Stories for component tags the product uses but never defines.
 *
 * These names appear in product templates (e.g. <FlotoUserPicker …>) but no
 * component is registered under them: not in the UI library, not in
 * src/components/_globals.js, not in plugins.js. Only the unit-test setup stubs
 * them (src/tests/setup.js). In the running product Vue cannot resolve the tag,
 * renders an empty unknown element and logs "Failed to resolve component".
 *
 * Each page shows exactly that:
 *   Before     the tag rendered as the product writes it (nothing appears) and
 *              the existing component it most likely meant
 *   Suggested  the suggested design-system component that covers it
 */
import { h, resolveComponent, defineComponent } from 'vue'
import { allVariants, usageOf } from '../../_shared/VariantSheet'
import { designMode, markSwitchable } from '../../_proposed/switch/mode'

const fmt = (n) => n.toLocaleString('en-US')

/** A stand-in component that renders the undefined tag the way the product does. */
export function notDefinedComponent(tag) {
  return defineComponent({
    name: `NotDefined${tag}`,
    inheritAttrs: false,
    setup(_, { attrs, slots }) {
      return () => {
        // resolveComponent returns the plain tag name when nothing is registered,
        // so h() creates the same empty unknown element the product renders.
        const C = resolveComponent(tag)
        return h(C, attrs, typeof C === 'string' ? slots.default?.() : slots)
      }
    },
  })
}

const box = 'border:1px dashed var(--border-color);border-radius:6px;padding:12px;min-height:44px;display:flex;align-items:center;gap:12px;background:var(--neutral-lightest)'
const note = 'font-size:12px;color:var(--neutral-regular);line-height:18px'
const pre = 'margin:0;padding:12px;border-radius:6px;background:var(--neutral-lightest);font-size:12px;line-height:18px;overflow:auto;white-space:pre'

/** What the product renders for the tag: an empty element, with an explanation. */
export const emptyRender = (tag, attrs = {}, children) =>
  h('div', { style: box }, [
    h(notDefinedComponent(tag), attrs, children ? { default: () => children } : undefined),
    h('span', { style: note }, [h('b', null, 'Nothing appears. '), `<${tag}> is not defined anywhere in the product, so Vue renders an empty element and logs "Failed to resolve component: ${tag}".`]),
  ])

/**
 * Build the meta + stories for one undefined tag.
 *   tag        'FlotoUserPicker'
 *   title      story title
 *   intent     one sentence: what the product code wanted
 *   closest    { name, render } the existing component it most likely meant (Before)
 *   suggested  (args) => vnode   the suggested component (Suggested)
 *   snippet    the product template, verbatim
 *   where      'path/file.vue:27'
 *   args, argTypes  props as the product passes them
 *   attrs      (args) => props passed to the undefined tag
 */
export function notDefinedStories({ tag, title, intent, closest, suggested, snippet, where, args = {}, argTypes = {}, attrs = (a) => a, decorators = [], parameters = {} }) {
  const u = usageOf(tag)
  const Stand = notDefinedComponent(tag)
  const Preview = defineComponent({
    props: { args: Object },
    setup(props) {
      markSwitchable()
      return () =>
        designMode.value === 'suggested'
          ? h('div', { style: 'display:flex;flex-direction:column;gap:8px;max-width:420px' }, [
              suggested(props.args),
              h('div', { style: note }, `Suggested: the design-system component that covers <${tag}>.`),
            ])
          : h('div', { style: 'display:flex;flex-direction:column;gap:12px;max-width:640px' }, [
              emptyRender(tag, attrs(props.args)),
              closest
                ? h('div', { style: 'display:flex;flex-direction:column;gap:6px' }, [
                    h('div', { style: note }, [h('b', null, 'Most likely meant: '), h('code', null, `<${closest.name}>`), ' (exists in the product):']),
                    h('div', { style: 'max-width:420px' }, [closest.render(props.args)]),
                  ])
                : null,
            ])
    },
  })

  const meta = {
    title,
    component: Stand,
    decorators,
    parameters: {
      ...parameters,
      docs: {
        description: {
          component: `**Not defined in the product.** \`<${tag}>\` is used ${fmt(u.uses)} time${u.uses === 1 ? '' : 's'} in ${fmt(u.files)} file${u.files === 1 ? '' : 's'}, but no component is registered under this name (only the unit-test setup stubs it). In the running product it renders nothing. ${intent}`,
        },
      },
    },
    args,
    argTypes,
    render: (a) => ({ components: { Preview }, setup: () => ({ a }), template: '<Preview :args="a" />' }),
  }

  const Playground = {}

  const InTheProduct = {
    name: 'In the product',
    render: () => ({
      setup: () => () =>
        h('div', { style: 'display:flex;flex-direction:column;gap:8px;max-width:720px' }, [
          h('div', { style: note }, [h('b', null, 'Product code '), h('code', null, where)]),
          h('pre', { style: pre }, snippet),
        ]),
    }),
  }

  const AllVariants = allVariants({
    component: Stand,
    name: tag,
    intro: `Not defined in the product: nothing renders today. ${intent}`,
    sections: [
      {
        title: 'As the product writes it',
        hint: 'rendered exactly like the product: an empty element',
        items: [{ label: snippet.split('\n')[0].trim().replace(/\s+$/, '') + (snippet.includes('\n') ? ' …' : ''), props: attrs(args), count: u.uses, wrap: (el) => h('div', { style: box }, [el, h('span', { style: note }, 'renders nothing')]) }],
      },
      ...(closest
        ? [{ title: `Most likely meant <${closest.name}>`, hint: 'an existing product component', items: [{ label: closest.name, component: { render: () => closest.render(args) } }] }]
        : []),
    ],
  })

  return { meta, Playground, InTheProduct, AllVariants }
}
