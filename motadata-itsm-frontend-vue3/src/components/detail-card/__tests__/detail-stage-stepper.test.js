/**
 * Test type: Component
 * Covers: components/detail-card/detail-stage-stepper.vue
 */
import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import DetailStageStepper from '@/components/detail-card/detail-stage-stepper.vue'

const STAGES = [
  { key: 'a', text: 'A', icon: 'one' },
  { key: 'b', text: 'B', icon: 'two' },
  { key: 'c', text: 'C', icon: 'three' },
]

function fills(props) {
  return mount(DetailStageStepper, { props: { stages: STAGES, ...props } })
    .findAll('.chg-stepper-item > div')
    .map((el) => el.attributes('style'))
}

const DONE = 'var(--tag-green-bg)'
const RUNNING = 'var(--primary)'
const PENDING = 'var(--neutral-lightest)'

describe('DetailStageStepper', () => {
  it('marks earlier stages done, the current one running and later ones pending', () => {
    const [a, b, c] = fills({ currentKey: 'b' })
    expect(a).toContain(DONE)
    expect(b).toContain(RUNNING)
    expect(c).toContain(PENDING)
  })

  it('marks every stage done once the final stage is reached', () => {
    fills({ currentKey: 'c', finalKey: 'c' }).forEach((style) => expect(style).toContain(DONE))
  })

  it('reads an unknown stage as the start of the workflow', () => {
    const [a, b] = fills({ currentKey: 'nope' })
    expect(a).toContain(RUNNING)
    expect(b).toContain(PENDING)
  })

  it('nests each segment 7px into the previous one', () => {
    const items = mount(DetailStageStepper, { props: { stages: STAGES, currentKey: 'a' } }).findAll(
      '.chg-stepper-item'
    )
    expect(items[0].classes()).not.toContain('-ml-[7px]')
    expect(items[1].classes()).toContain('-ml-[7px]')
  })
})
