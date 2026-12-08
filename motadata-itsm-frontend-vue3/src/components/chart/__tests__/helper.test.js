import { describe, it, expect } from 'vitest'
import {
  FontSizeMap,
  WidgetTypeConstants,
  DateFormat,
  TimeFormat,
  getWidgetProperties,
} from '../helper'

describe('chart helper', () => {
  describe('FontSizeMap', () => {
    it('has small, medium, large keys', () => {
      expect(FontSizeMap.small).toBe('11px')
      expect(FontSizeMap.medium).toBe('13px')
      expect(FontSizeMap.large).toBe('15px')
    })
  })

  describe('WidgetTypeConstants', () => {
    it('has expected chart types', () => {
      expect(WidgetTypeConstants.CHART).toBe('chart')
      expect(WidgetTypeConstants.PIE).toBe('pie')
      expect(WidgetTypeConstants.LINE).toBe('line')
      expect(WidgetTypeConstants.AREA).toBe('area')
      expect(WidgetTypeConstants.VERTICAL_BAR).toBe('column')
      expect(WidgetTypeConstants.HORIZONTAL_BAR).toBe('bar')
      expect(WidgetTypeConstants.GRID).toBe('grid')
      expect(WidgetTypeConstants.METRIC).toBe('Metric')
      expect(WidgetTypeConstants.GAUGE).toBe('Gauge')
      expect(WidgetTypeConstants.SANKEY).toBe('Sankey')
      expect(WidgetTypeConstants.CUSTOM).toBe('Custom')
    })
  })

  describe('DateFormat', () => {
    it('is DD/MM/YYYY', () => {
      expect(DateFormat).toBe('DD/MM/YYYY')
    })
  })

  describe('TimeFormat', () => {
    it('is HH:mm:ss', () => {
      expect(TimeFormat).toBe('HH:mm:ss')
    })
  })

  describe('getWidgetProperties', () => {
    it('returns chart properties for CHART category', () => {
      const props = getWidgetProperties('chart')
      expect(props.headerProperty).toBeDefined()
      expect(props.labelProperty).toBeDefined()
      expect(props.labelProperty.rotation).toBe(0)
      expect(props.labelProperty.legendEnabled).toBe(false)
    })

    it('returns grid properties for GRID category', () => {
      const props = getWidgetProperties('grid')
      expect(props.headerProperty.tableHeaderFontSize).toBe('small')
      expect(props.columnProperty).toBeDefined()
      expect(Array.isArray(props.colorProperty)).toBe(true)
    })

    it('returns grid properties for TOPN category', () => {
      const props = getWidgetProperties('TopN')
      expect(props.columnProperty).toBeDefined()
    })

    it('returns grid properties for CUSTOM category', () => {
      const props = getWidgetProperties('Custom')
      expect(props.columnProperty).toBeDefined()
    })

    it('returns common properties for unknown category', () => {
      const props = getWidgetProperties('unknown')
      expect(props.headerProperty).toBeDefined()
      expect(props.headerProperty.fontSize).toBe('small')
      expect(props.labelProperty).toBeUndefined()
    })
  })
})
