import { describe, it, expect, vi, afterEach } from 'vitest'

vi.mock('color', () => ({
  default: (c) => ({
    alpha: (a) => ({
      toString: () => `${c}-alpha-${a}`,
    }),
    isDark: () => c === 'rgb(0, 0, 0)',
  }),
}))

import { handleRenderEvent, handleLoadEvent, renderLegendElements } from '../chart-events'

describe('chart-events', () => {
  describe('handleRenderEvent', () => {
    it('is a function', () => {
      expect(typeof handleRenderEvent).toBe('function')
    })

    it('does nothing when no anomaly series', () => {
      const ctx = {
        series: [{ options: { isAnomalySeries: false } }],
      }
      // Should not throw
      expect(() => handleRenderEvent.call(ctx)).not.toThrow()
    })

    it('does nothing when anomaly series has no data', () => {
      const ctx = {
        series: [{ options: { isAnomalySeries: true }, data: [] }],
      }
      expect(() => handleRenderEvent.call(ctx)).not.toThrow()
    })

    function makeRendererCtx({ existingId = false } = {}) {
      const childNode = { setAttribute: vi.fn() }
      const anomalyGroupEl = {
        setAttribute: vi.fn(),
        childNodes: [childNode],
      }
      const removeMock = vi.fn()
      // chained attr API for createElement('rect') / createElement('path')
      const chain = (extra = {}) => {
        const obj = { attr: vi.fn(() => obj), add: vi.fn(), ...extra }
        return obj
      }
      const maskEl = { id: '' }
      const mask = { element: maskEl, add: vi.fn() }
      const newGroup = { element: { id: '' }, add: vi.fn() }
      const renderer = {
        boxWrapper: {
          element: {
            getElementById: vi.fn(() => (existingId ? { remove: removeMock } : null)),
          },
        },
        g: vi.fn(() => ({ add: vi.fn(() => newGroup) })),
        createElement: vi.fn((tag) => {
          if (tag === 'mask') return mask
          return chain()
        }),
      }
      const areaSeries = {
        type: 'areasplinerange',
        group: { renderer },
        area: {
          element: { getAttribute: vi.fn(() => 'M0,0 L10,10') },
        },
      }
      const anomalySeries = {
        options: { isAnomalySeries: true, guid: 'abc' },
        data: [{ x: 1 }],
        group: { element: anomalyGroupEl },
      }
      return {
        ctx: {
          series: [anomalySeries, areaSeries],
          clipBox: { x: 1, y: 2, width: 100, height: 50 },
        },
        removeMock,
        anomalyGroupEl,
        childNode,
      }
    }

    it('renders mask group when anomaly series present (no existing id)', () => {
      const { ctx, anomalyGroupEl, childNode } = makeRendererCtx({ existingId: false })
      handleRenderEvent.call(ctx)
      expect(anomalyGroupEl.setAttribute).toHaveBeenCalledWith('mask', 'url(#mask-abc)')
      expect(childNode.setAttribute).toHaveBeenCalledWith('mask', 'url(#mask-abc)')
    })

    it('removes existing group with same id', () => {
      const { ctx, removeMock } = makeRendererCtx({ existingId: true })
      handleRenderEvent.call(ctx)
      expect(removeMock).toHaveBeenCalled()
    })
  })

  describe('justifyRotatedDataLabels (via handleRenderEvent)', () => {
    // a rotated label is taller than its upright box; Highcharts offsets y by half the
    // difference, so the shift target is alignAttr.y + 15 here
    const ROTATED_HEIGHT = 40
    const UPRIGHT_HEIGHT = 10

    function makeLabel({ y, alignY }) {
      const state = { y }
      return {
        state,
        rotation: -90,
        alignAttr: { x: 0, y: alignY },
        options: { color: 'var(--page-text-color)' },
        getBBox: (reload, rotation) => ({
          width: 10,
          height: rotation === 0 ? UPRIGHT_HEIGHT : ROTATED_HEIGHT,
        }),
        attr(arg) {
          if (typeof arg === 'string') {
            return state[arg]
          }
          Object.assign(state, arg)
          return this
        },
        css: vi.fn(),
      }
    }

    function makeCtx({ type = 'column', y = -10, alignY = -10, shapeY = 100, graphic } = {}) {
      const label = makeLabel({ y, alignY })
      return {
        label,
        ctx: {
          inverted: false,
          series: [
            {
              type,
              options: {},
              points: [{ dataLabel: label, shapeArgs: { y: shapeY }, graphic }],
            },
          ],
        },
      }
    }

    it('drops a label that overflows the plot top inside its column', () => {
      const { ctx, label } = makeCtx()
      handleRenderEvent.call(ctx)
      // 100 + 4 + (40 - 10) / 2
      expect(label.state.y).toBe(119)
    })

    it('moves the model with the label so Highcharts sees it as placed', () => {
      const { ctx, label } = makeCtx()
      handleRenderEvent.call(ctx)
      expect(label.alignAttr.y).toBe(104)
    })

    it('does not shift the label again on a second render without a re-align', () => {
      const { ctx, label } = makeCtx()
      handleRenderEvent.call(ctx)
      handleRenderEvent.call(ctx)
      expect(label.state.y).toBe(119)
    })

    it('re-applies the shift after Highcharts re-aligns the label', () => {
      const { ctx, label } = makeCtx()
      handleRenderEvent.call(ctx)
      label.state.y = -10
      label.alignAttr.y = -10
      handleRenderEvent.call(ctx)
      expect(label.state.y).toBe(119)
    })

    it('leaves labels that fit inside the plot alone', () => {
      const { ctx, label } = makeCtx({ y: 20, alignY: 20 })
      handleRenderEvent.call(ctx)
      expect(label.state.y).toBe(20)
    })

    it('ignores non-column series', () => {
      const { ctx, label } = makeCtx({ type: 'pie' })
      handleRenderEvent.call(ctx)
      expect(label.state.y).toBe(-10)
    })
  })

  describe('applyInsideLabelContrast (via handleRenderEvent)', () => {
    const LABEL_SIZE = { width: 40, height: 10 }

    function makeCtx({ type = 'bar', alignAttr, shapeArgs, styles, inverted = false }) {
      const label = {
        alignAttr,
        rotation: 0,
        text: { styles: styles === undefined ? { color: 'var(--page-text-color)' } : styles },
        options: {},
        getBBox: () => LABEL_SIZE,
        attr: vi.fn(),
        css: vi.fn(),
      }
      return {
        label,
        ctx: {
          inverted,
          plotSizeX: 400,
          plotSizeY: 200,
          series: [
            {
              type,
              options: {},
              points: [
                {
                  dataLabel: label,
                  shapeArgs,
                  graphic: { element: {} },
                },
              ],
            },
          ],
        },
      }
    }

    afterEach(() => {
      vi.unstubAllGlobals()
    })

    it('uses the light colour for a label sitting on a dark bar', () => {
      vi.stubGlobal('getComputedStyle', () => ({ fill: 'rgb(0, 0, 0)' }))
      const { ctx, label } = makeCtx({
        alignAttr: { x: 50, y: 20 },
        shapeArgs: { x: 0, y: 10, width: 200, height: 30 },
      })
      handleRenderEvent.call(ctx)
      expect(label.css).toHaveBeenCalledWith({ color: 'var(--chart-label-on-dark)' })
    })

    it('uses the dark colour for a label sitting on a light bar', () => {
      vi.stubGlobal('getComputedStyle', () => ({ fill: 'rgb(255, 255, 255)' }))
      const { ctx, label } = makeCtx({
        alignAttr: { x: 50, y: 20 },
        shapeArgs: { x: 0, y: 10, width: 200, height: 30 },
      })
      handleRenderEvent.call(ctx)
      expect(label.css).toHaveBeenCalledWith({ color: 'var(--chart-label-on-light)' })
    })

    it('applies to columns as well as bars', () => {
      vi.stubGlobal('getComputedStyle', () => ({ fill: 'rgb(0, 0, 0)' }))
      const { ctx, label } = makeCtx({
        type: 'column',
        alignAttr: { x: 50, y: 20 },
        shapeArgs: { x: 0, y: 10, width: 200, height: 30 },
      })
      handleRenderEvent.call(ctx)
      expect(label.css).toHaveBeenCalledWith({ color: 'var(--chart-label-on-dark)' })
    })

    it('restores the default colour for a label outside its bar', () => {
      vi.stubGlobal('getComputedStyle', () => ({ fill: 'rgb(0, 0, 0)' }))
      const { ctx, label } = makeCtx({
        alignAttr: { x: 210, y: 20 },
        shapeArgs: { x: 0, y: 10, width: 200, height: 30 },
      })
      handleRenderEvent.call(ctx)
      expect(label.css).toHaveBeenCalledWith({ color: 'var(--page-text-color)' })
    })

    it('reads the base colour off the inner text element, not the label wrapper', () => {
      vi.stubGlobal('getComputedStyle', () => ({ fill: 'rgb(0, 0, 0)' }))
      const { ctx, label } = makeCtx({
        alignAttr: { x: 50, y: 20 },
        shapeArgs: { x: 0, y: 10, width: 200, height: 30 },
      })
      handleRenderEvent.call(ctx)
      // the label moves off its bar on the next pass and must go back to the page colour
      label.alignAttr.x = 210
      handleRenderEvent.call(ctx)
      expect(label.css).toHaveBeenLastCalledWith({ color: 'var(--page-text-color)' })
    })

    it('swaps the axes for inverted bar charts', () => {
      vi.stubGlobal('getComputedStyle', () => ({ fill: 'rgb(0, 0, 0)' }))
      // shapeArgs in un-inverted space maps to x 150..180, y 380..400 on screen
      const { ctx, label } = makeCtx({
        inverted: true,
        alignAttr: { x: 140, y: 380 },
        shapeArgs: { x: 0, y: 20, width: 20, height: 30 },
      })
      handleRenderEvent.call(ctx)
      expect(label.css).toHaveBeenCalledWith({ color: 'var(--chart-label-on-dark)' })
    })

    it('ignores series that are not bars or columns', () => {
      vi.stubGlobal('getComputedStyle', () => ({ fill: 'rgb(0, 0, 0)' }))
      const { ctx, label } = makeCtx({
        type: 'pie',
        alignAttr: { x: 50, y: 20 },
        shapeArgs: { x: 0, y: 10, width: 200, height: 30 },
      })
      handleRenderEvent.call(ctx)
      expect(label.css).not.toHaveBeenCalled()
    })
  })

  describe('handleLoadEvent', () => {
    it('is a function', () => {
      expect(typeof handleLoadEvent).toBe('function')
    })

    it('updates areaspline series with linear gradient and records time range', () => {
      const updateFn = vi.fn()
      const update2 = vi.fn()
      const ctx = {
        options: { chart: { type: 'areaspline' } },
        series: [
          { color: '#f00', options: { type: 'areaspline' }, update: updateFn },
          { color: '#0f0', options: { type: 'line' }, update: update2 },
        ],
        xAxis: [{ getExtremes: () => ({ min: 10, max: 20 }) }],
        userOptions: {},
        legend: {
          destroy: vi.fn(),
          render: vi.fn(),
          options: { itemDistance: 10 },
          maxItemWidth: 50,
        },
        plotBox: { width: 200 },
        redraw: vi.fn(),
      }
      handleLoadEvent.call(ctx)
      // First series is areaspline (chart type matches) → updated
      expect(updateFn).toHaveBeenCalled()
      // Second series options.type is 'line' but chart type is 'areaspline' so it also gets updated
      expect(update2).toHaveBeenCalled()
      expect(ctx.userOptions.initialTimeRange).toEqual({ min: 10, max: 20 })
      expect(ctx.redraw).toHaveBeenCalled()
    })

    it('skips update when neither chart nor series is areaspline', () => {
      const update = vi.fn()
      const ctx = {
        options: { chart: { type: 'column' } },
        series: [{ color: '#000', options: { type: 'column' }, update }],
        xAxis: [{ getExtremes: () => ({ min: 0, max: 1 }) }],
        userOptions: {},
        legend: {
          destroy: vi.fn(),
          render: vi.fn(),
          options: { itemDistance: 1 },
          maxItemWidth: 1,
        },
        plotBox: { width: 100 },
        redraw: vi.fn(),
      }
      handleLoadEvent.call(ctx)
      expect(update).not.toHaveBeenCalled()
      expect(ctx.userOptions.initialTimeRange).toEqual({ min: 0, max: 1 })
    })
  })

  describe('renderLegendElements', () => {
    it('is a function', () => {
      expect(typeof renderLegendElements).toBe('function')
    })

    it('adjusts legend width based on container', () => {
      const ctx = {
        legend: {
          destroy: vi.fn(),
          render: vi.fn(),
          options: { enabled: true, itemDistance: 10, width: 0 },
          maxItemWidth: 100,
        },
        plotBox: { width: 500 },
      }
      renderLegendElements.call(ctx)
      // 100*2 + 10 = 210 < 500, so width = 210
      expect(ctx.legend.options.width).toBe(210)
      expect(ctx.legend.render).toHaveBeenCalled()
    })

    it('sets legend width to maxItemWidth when container is small', () => {
      const ctx = {
        legend: {
          destroy: vi.fn(),
          render: vi.fn(),
          options: { enabled: true, itemDistance: 10, width: 0 },
          maxItemWidth: 100,
        },
        plotBox: { width: 150 },
      }
      renderLegendElements.call(ctx)
      // 100*2 + 10 = 210 > 150, so width = 100
      expect(ctx.legend.options.width).toBe(100)
    })

    it('leaves a disabled legend unrendered', () => {
      const ctx = {
        legend: { destroy: vi.fn(), render: vi.fn(), options: { enabled: false } },
        plotBox: { width: 500 },
      }
      renderLegendElements.call(ctx)
      expect(ctx.legend.render).not.toHaveBeenCalled()
    })
  })
})
