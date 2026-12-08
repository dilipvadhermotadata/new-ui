// <MSteps> + <MStep> children → <DsSteps>. Steps are read from the default slot (like Ant), so <MStep> needs no adapter.
import { h } from 'vue'
import DsSteps from '../../DsSteps.vue'
import { flat, propsOf, textOf, call } from './_vnodes'

const STATUS = { finish: 'complete', process: 'current', wait: 'upcoming', error: 'error' }

export default (p, slots, { bool }) => {
  const current = Number(p.active ?? p.current ?? 0)
  const children = flat(slots.default?.() || []).filter((v) => typeof v.type === 'object')
  const steps = children.map((v, i) => {
    const pr = propsOf(v)
    const ch = v.children || {}
    let status = STATUS[pr.status]
    // The Steps-level status (error / finish) applies to the current step, like Ant.
    if (!status && i === current && STATUS[p.status]) status = STATUS[p.status]
    if (!status && p.status === 'finish' && i < current) status = 'complete'
    return {
      title: pr.title ?? (ch.title ? textOf(ch.title()) : ''),
      description: pr.description ?? (ch.description ? textOf(ch.description()) : undefined),
      status,
      disabled: bool(pr.disabled),
      icon: ch.icon,
    }
  })
  return h(DsSteps, {
    steps,
    current,
    direction: p.direction === 'vertical' ? 'vertical' : 'horizontal',
    size: p.size === 'small' ? 'sm' : 'md',
    clickable: !!p.onChange,
    onSelect: (i) => call(p.onChange, i),
    class: p.class,
    style: p.style,
  })
}
