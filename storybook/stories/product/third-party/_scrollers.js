/**
 * vue-virtual-scroller (third-party), registered globally by the product in
 * src/plugins.js: RecycleScroller, DynamicScroller, DynamicScrollerItem.
 * They render only the rows in view, so lists with thousands of items stay fast.
 * The product uses them in two places:
 *   RecycleScroller      components/hierarchy/InfiniteTree.vue (category / location trees),
 *                        fixed row height
 *   DynamicScroller(+Item) data-picker/option-picker/requester-email-selector.vue and other
 *                        large pickers, rows that size themselves (min 54px)
 * The stories resolve the globally registered components, exactly as the product does.
 * Third-party: no change in the suggested design system (it stays inside Data table / Select).
 */
import { h, resolveComponent, defineComponent } from 'vue'

const NAMES = ['Aarav Shah', 'Priya Nair', 'Rohan Mehta', 'Sara Khan', 'Vikram Rao', 'Neha Joshi', 'Arjun Iyer', 'Kavya Reddy']
const DEPTS = ['Finance', 'IT Operations', 'Human Resources', 'Facilities', 'Sales']

/** Tree rows like InfiniteTree: name with depth indent. */
export const treeRows = (n) =>
  Array.from({ length: n }, (_, i) => ({ id: i + 1, key: i + 1, depth: i % 3, name: `${['Hardware', 'Laptop', 'Battery issue'][i % 3]} ${Math.floor(i / 3) + 1}` }))

/** Requester options like requester-email-selector: name + email, some with a second line. */
export const emailRows = (n) =>
  Array.from({ length: n }, (_, i) => {
    const name = NAMES[i % NAMES.length]
    return { key: i + 1, name: `${name} ${Math.floor(i / NAMES.length) + 1}`, email: `${name.toLowerCase().replace(' ', '.')}${i + 1}@acme.com`, dept: i % 4 === 0 ? DEPTS[i % DEPTS.length] : '' }
  })

const frame = 'height:320px;border:1px solid var(--border-color);border-radius:6px;background:var(--page-background-color);overflow:hidden;display:flex;flex-direction:column'
const rowStyle = 'display:flex;align-items:center;gap:8px;padding:0 12px;font-size:13px;color:var(--page-text-color);border-bottom:1px solid var(--border-color)'

/** RecycleScroller as InfiniteTree uses it (fixed row height, buffer 500). */
export const RecycleDemo = defineComponent({
  name: 'RecycleScrollerDemo',
  props: { count: { type: Number, default: 5000 }, itemSize: { type: Number, default: 36 }, buffer: { type: Number, default: 500 } },
  setup(props) {
    return () => {
      const RS = resolveComponent('RecycleScroller')
      return h('div', { style: frame + ';width:380px' }, [
        h('div', { style: 'padding:6px 12px;font-size:12px;color:var(--neutral-regular);border-bottom:1px solid var(--border-color)' }, `${props.count.toLocaleString('en-US')} tree rows, only the visible ones are rendered`),
        h(RS, { class: 'flex-1', style: 'height:100%', items: treeRows(props.count), itemSize: props.itemSize, buffer: props.buffer, keyField: 'key' }, {
          default: ({ item }) =>
            h('div', { style: `${rowStyle};height:${props.itemSize}px;padding-left:${12 + item.depth * 20}px` }, [
              h('span', { style: 'color:var(--neutral-regular)' }, item.depth < 2 ? '▸' : '•'),
              h('span', null, item.name),
            ]),
        }),
      ])
    }
  },
})

/** DynamicScroller + DynamicScrollerItem as requester-email-selector uses them (min 54px rows). */
export const DynamicDemo = defineComponent({
  name: 'DynamicScrollerDemo',
  props: { count: { type: Number, default: 2000 }, minItemSize: { type: Number, default: 54 } },
  setup(props) {
    return () => {
      const DS = resolveComponent('DynamicScroller')
      const DSI = resolveComponent('DynamicScrollerItem')
      return h('div', { style: frame + ';width:380px' }, [
        h('div', { style: 'padding:6px 12px;font-size:12px;color:var(--neutral-regular);border-bottom:1px solid var(--border-color)' }, `${props.count.toLocaleString('en-US')} requesters, rows size themselves`),
        h(DS, { class: 'scroller', style: 'height:100%', items: emailRows(props.count), minItemSize: props.minItemSize, keyField: 'key', emitUpdate: false }, {
          default: ({ item, index, active }) =>
            h(DSI, { item, active, sizeDependencies: [item.name, item.dept], dataIndex: index }, {
              default: () =>
                h('div', { style: `${rowStyle};flex-direction:column;align-items:flex-start;justify-content:center;gap:2px;min-height:${props.minItemSize}px;padding-top:6px;padding-bottom:6px` }, [
                  h('span', { style: 'font-weight:600' }, item.name),
                  h('span', { style: 'font-size:12px;color:var(--neutral-regular)' }, item.email),
                  item.dept ? h('span', { style: 'font-size:12px;color:var(--neutral-regular)' }, item.dept) : null,
                ]),
            }),
        }),
      ])
    }
  },
})
