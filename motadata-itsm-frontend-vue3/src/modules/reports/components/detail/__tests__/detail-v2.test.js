import { describe, it, expect } from 'vitest'
import { shallowMount } from '@vue/test-utils'

import DetailV2 from '../detail-v2.vue'
import HeaderV2 from '../header-v2.vue'
import PrimaryRowV2 from '../primary-row-v2.vue'

const REPORT = { id: 10, name: 'SLA Breach Summary', moduleName: 'request' }

const stubs = {
  FlotoFixedView: { template: '<div><slot /></div>' },
  FlotoScrollView: { name: 'FlotoScrollView', template: '<div class="scroll"><slot /></div>' },
}

const mountDetail = (slots = {}) =>
  shallowMount(DetailV2, {
    props: { resource: REPORT, moduleName: 'request' },
    slots,
    global: { stubs },
  })

describe('ReportDetailV2', () => {
  it('passes the report and module to the default header and meta row', () => {
    const w = mountDetail()
    expect(w.findComponent(HeaderV2).props()).toMatchObject({
      resource: REPORT,
      moduleName: 'request',
    })
    expect(w.findComponent(PrimaryRowV2).props('resource')).toEqual(REPORT)
  })

  it('renders the report result inside the scroll body', () => {
    const w = mountDetail({ default: '<p id="result">rows</p>' })
    expect(w.find('.scroll #result').exists()).toBe(true)
  })

  it('lets a page replace the header and meta row', () => {
    const w = mountDetail({
      header: '<h1 id="custom-header" />',
      'primary-row': '<div id="custom-row" />',
    })
    expect(w.find('#custom-header').exists()).toBe(true)
    expect(w.find('#custom-row').exists()).toBe(true)
    expect(w.findComponent(HeaderV2).exists()).toBe(false)
    expect(w.findComponent(PrimaryRowV2).exists()).toBe(false)
  })

  it('exposes the scroll column so callers can scroll the result', () => {
    const w = mountDetail()
    expect(w.vm.leftScrollRef).toBe(w.findComponent({ name: 'FlotoScrollView' }).vm)
  })
})
