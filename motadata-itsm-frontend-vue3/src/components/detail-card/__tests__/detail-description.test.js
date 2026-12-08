/**
 * Test type: Component
 * Covers: components/detail-card/detail-description.vue — the shared
 * above-the-tabs description block on every V2 detail page.
 */
import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import DetailDescription from '../detail-description.vue'

const mountWith = (props) => mount(DetailDescription, { props })

describe('DetailDescription', () => {
  it('renders the description inside the read-more clamp', () => {
    const wrapper = mountWith({ description: '<p>Installed on <b>VM</b></p>' })
    expect(wrapper.html()).toContain('<b>VM</b>')
  })

  it('sanitises the html before rendering it', () => {
    const wrapper = mountWith({ description: '<b>safe</b><img src=x onerror="bad()">' })
    expect(wrapper.html()).toContain('<b>safe</b>')
    expect(wrapper.html()).not.toContain('bad()')
  })

  it('renders nothing without a description', () => {
    for (const description of ['', null, undefined]) {
      expect(mountWith({ description }).find('div').exists()).toBe(false)
    }
  })

  it('renders nothing for rich-text bodies with no visible text', () => {
    expect(mountWith({ description: '<p></p>' }).find('div').exists()).toBe(false)
    expect(mountWith({ description: '<p>&nbsp; </p><br>' }).find('div').exists()).toBe(false)
  })

  it('renders nothing when a form rule hides the field', () => {
    expect(mountWith({ description: 'Body', hidden: true }).find('div').exists()).toBe(false)
  })
})
