import { describe, it, expect } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import Constants from '@constants'

import HeaderV2 from '../header-v2.vue'

const REPORT = { id: 10, name: 'SLA Breach Summary — July', moduleName: 'request' }

function mountHeader(props = {}) {
  return shallowMount(HeaderV2, {
    props: { resource: REPORT, moduleName: 'request', ...props },
  })
}

function headerProps(wrapper) {
  return wrapper.findComponent({ name: 'DetailHeaderV2' }).props()
}

describe('ReportDetailHeaderV2', () => {
  it('drops the id pill — a report is named, not numbered', () => {
    expect(headerProps(mountHeader()).hidePill).toBe(true)
  })

  it('puts the report name in the title', () => {
    expect(headerProps(mountHeader()).titleText).toBe(REPORT.name)
  })

  it('copies a link to the reports preview route, like ticket and asset', () => {
    const props = headerProps(mountHeader())
    expect(props.copyableLink).toBe(true)
    expect(props.routeName).toBe('reports')
    expect(props.routeAction).toBe('preview')
    expect(props.routeParams).toEqual({ moduleName: 'request' })
  })

  it("scopes prev/next to reports, not the reported module's records", () => {
    // `request` here would step through the request list's ids from a report.
    expect(headerProps(mountHeader()).moduleName).toBe(Constants.REPORT)
  })
})
