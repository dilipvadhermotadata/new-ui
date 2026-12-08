import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

vi.mock('leaflet', () => ({ default: { icon: () => ({ icon: true }) } }))
vi.mock('leaflet/dist/leaflet.css', () => ({}))
vi.mock('leaflet-geosearch/dist/geosearch.css', () => ({}))
vi.mock('leaflet/dist/images/marker-icon-2x.png', () => ({ default: '2x.png' }))
vi.mock('leaflet/dist/images/marker-icon.png', () => ({ default: 'icon.png' }))
vi.mock('leaflet/dist/images/marker-shadow.png', () => ({ default: 'shadow.png' }))
vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('@/constants', () => ({ default: { ASSET_HARDWARE: 'asset_hardware' } }))

const geo = vi.hoisted(() => ({ controls: [], reverse: vi.fn(), push: vi.fn(), route: vi.fn() }))
vi.mock('leaflet-geosearch', () => ({
  OpenStreetMapProvider: class {},
  GeoSearchControl: class {
    constructor(opts) {
      this.opts = opts
      geo.controls.push(this)
    }
  },
}))
vi.mock('@utils/geo-reverse', () => ({ reverseGeocode: (...a) => geo.reverse(...a) }))
vi.mock('vue-router', () => ({ useRouter: () => ({ push: geo.push }) }))
vi.mock('@/state/modulesStore', () => ({ useModulesStore: () => ({ getModuleRoute: geo.route }) }))

const { LMap, LMarker, LTooltip, mapObject } = await vi.hoisted(async () => {
  const { defineComponent, h } = await import('vue')
  const mapObject = {
    invalidateSize: vi.fn(),
    fitBounds: vi.fn(),
    addControl: vi.fn(),
    handlers: {},
    on(evt, cb) {
      this.handlers[evt] = cb
    },
  }
  return {
    mapObject,
    LMap: defineComponent({
      name: 'LMap',
      props: ['zoom', 'center', 'useGlobalLeaflet'],
      emits: ['click', 'ready', 'update:zoom', 'update:center'],
      setup: (_, { slots }) => ({ leafletObject: mapObject }),
      render() {
        return h('div', { class: 'l-map' }, this.$slots.default?.())
      },
    }),
    LMarker: defineComponent({
      name: 'LMarker',
      props: ['latLng', 'icon', 'draggable'],
      emits: ['click', 'dragstart', 'dragend'],
      render() {
        return h('div', { class: 'l-marker' }, this.$slots.default?.())
      },
    }),
    LTooltip: defineComponent({
      name: 'LTooltip',
      props: ['content'],
      setup: () => () => h('i', { class: 'tip' }),
    }),
  }
})
vi.mock('@vue-leaflet/vue-leaflet', () => ({
  LMap,
  LMarker,
  LTooltip,
  LTileLayer: { name: 'LTileLayer', render: () => null },
}))

import LeafletGeoMap from '../leaflet-geo-map.vue'

let wrappers = []
const mountMap = (props = {}) => {
  const wrapper = mount(LeafletGeoMap, {
    props: { coordinates: {}, ...props },
    attachTo: document.body,
  })
  wrappers.push(wrapper)
  return wrapper
}
const map = (w) => w.findComponent(LMap)
const markers = (w) => w.findAllComponents(LMarker)
const state = (w) => w.vm.$.setupState
const changes = (w) => w.emitted('change') || []

beforeEach(() => {
  vi.clearAllMocks()
  geo.controls.length = 0
  geo.reverse.mockResolvedValue('12 Main St, Pune')
  geo.route.mockReturnValue({ name: 'asset-view' })
  mapObject.handlers = {}
  vi.spyOn(console, 'error').mockImplementation(() => {})
})
afterEach(() => {
  wrappers.forEach((w) => w.unmount())
  wrappers = []
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('picking a location', () => {
  it('ignores clicks unless selection is allowed', async () => {
    const w = mountMap()
    map(w).vm.$emit('click', { latlng: { lat: 1, lng: 2 } })
    await flushPromises()
    expect(w.emitted('currentPosition')).toBeUndefined()
    expect(changes(w)).toHaveLength(0)
  })

  it('a click drops the pin, reports it at once, then again with the address', async () => {
    const w = mountMap({ allowLocationSelection: true })
    map(w).vm.$emit('click', { latlng: { lat: 18.5, lng: 73.8 } })
    expect(w.emitted('currentPosition')[0][0]).toMatchObject({ lat: 18.5, lng: 73.8 })
    await flushPromises()
    expect(geo.reverse).toHaveBeenCalledWith(18.5, 73.8)
    expect(changes(w)[0][0]).toEqual({ position: { lat: 18.5, lng: 73.8 }, address: '' })
    expect(changes(w).at(-1)[0]).toEqual({
      position: { lat: 18.5, lng: 73.8 },
      address: '12 Main St, Pune',
    })
    expect(markers(w)).toHaveLength(1)
    expect(markers(w)[0].props('latLng')).toEqual([18.5, 73.8])
  })

  it('ignores a click without coordinates', async () => {
    const w = mountMap({ allowLocationSelection: true })
    map(w).vm.$emit('click', {})
    await flushPromises()
    expect(w.emitted('currentPosition')).toBeUndefined()
  })

  it('shows no pin until a location exists', () => {
    expect(markers(mountMap({ allowLocationSelection: true }))).toHaveLength(0)
  })

  it('still reports the position when the address lookup fails', async () => {
    geo.reverse.mockRejectedValue(new Error('offline'))
    const w = mountMap({ allowLocationSelection: true })
    map(w).vm.$emit('click', { latlng: { lat: 1, lng: 2 } })
    await flushPromises()
    expect(changes(w).at(-1)[0].address).toBe('')
    expect(state(w).loading).toBe(false)
    expect(console.error).toHaveBeenCalled()
  })

  it('drops a stale address when a newer pin was placed meanwhile', async () => {
    let first
    geo.reverse.mockImplementationOnce(() => new Promise((r) => (first = r)))
    const w = mountMap({ allowLocationSelection: true })
    map(w).vm.$emit('click', { latlng: { lat: 1, lng: 2 } })
    await flushPromises()
    geo.reverse.mockResolvedValueOnce('Second place')
    map(w).vm.$emit('click', { latlng: { lat: 3, lng: 4 } })
    await flushPromises()
    first('First place')
    await flushPromises()
    const addresses = changes(w).map((c) => c[0].address)
    expect(addresses).not.toContain('First place')
    expect(addresses.at(-1)).toBe('Second place')
  })

  it('dragging the pin updates the position from the marker', async () => {
    const w = mountMap({ allowLocationSelection: true, coordinates: { lat: 1, lng: 2 } })
    await flushPromises()
    const marker = markers(w)[0]
    marker.vm.$emit('dragstart')
    expect(state(w).dragging).toBe(true)
    marker.vm.$emit('dragend', { target: { getLatLng: () => ({ lat: 5, lng: 6 }) } })
    await flushPromises()
    expect(state(w).dragging).toBe(false)
    expect(state(w).position).toEqual({ lat: 5, lng: 6 })
  })
})

describe('selection tooltip', () => {
  const tip = (w) => w.findComponent(LTooltip).props('content')
  const pick = async (w, lat, lng) => {
    map(w).vm.$emit('click', { latlng: { lat, lng } })
    await flushPromises()
  }

  it('shows coordinates and a line-broken, escaped address', async () => {
    geo.reverse.mockResolvedValue('<b>Hall</b>, Pune')
    const w = mountMap({ allowLocationSelection: true })
    await pick(w, 1.5, 2.5)
    expect(tip(w)).toContain('&lt;b&gt;Hall&lt;/b&gt;<br/> Pune')
    expect(tip(w)).toContain('latitude')
    expect(tip(w)).toContain('1.5')
    expect(tip(w)).toContain('2.5')
  })

  it('shows loading while the address is fetched and an ellipsis while dragging', async () => {
    geo.reverse.mockReturnValue(new Promise(() => {}))
    const w = mountMap({ allowLocationSelection: true })
    await pick(w, 1, 2)
    expect(tip(w)).toBe('loading...')
    markers(w)[0].vm.$emit('dragstart')
    await flushPromises()
    expect(tip(w)).toBe('...')
  })

  it('has no tooltip when tooltips are off', async () => {
    const w = mountMap({ allowLocationSelection: true, allowTooltip: false })
    await pick(w, 1, 2)
    expect(markers(w)).toHaveLength(1)
    expect(w.findComponent(LTooltip).exists()).toBe(false)
  })
})

describe('saved coordinates', () => {
  it.each([
    ['lat/lng', { lat: 10, lng: 20 }],
    ['latitude/longitude', { latitude: 10, longitude: 20 }],
    ['numeric strings', { lat: '10', lng: '20' }],
  ])('centres and zooms on %s', async (_n, coordinates) => {
    const w = mountMap({ coordinates })
    await flushPromises()
    expect(state(w).center).toEqual([10, 20])
    expect(state(w).zoom).toBe(13)
    expect(state(w).position).toEqual({ lat: 10, lng: 20 })
  })

  it.each([
    ['empty', {}],
    ['partial', { lat: 10 }],
    ['garbage', { lat: 'x', lng: 'y' }],
    ['null', null],
  ])('ignores %s coordinates', async (_n, coordinates) => {
    const w = mountMap({ coordinates })
    await flushPromises()
    expect(state(w).center).toEqual([0, 0])
    expect(state(w).zoom).toBe(2)
  })

  it('follows coordinates that arrive later', async () => {
    const w = mountMap()
    await w.setProps({ coordinates: { lat: 7, lng: 8 } })
    await flushPromises()
    expect(state(w).center).toEqual([7, 8])
    expect(changes(w).at(-1)[0].position).toEqual({ lat: 7, lng: 8 })
  })
})

describe('asset markers', () => {
  const LOCS = [
    {
      id: 1,
      latLng: { lat: 1, lng: 2 },
      assetId: 'AST-1',
      assetName: '<i>Laptop</i>',
      locationName: 'HQ',
    },
    { id: 2, latLng: { lat: 3, lng: 4 } },
  ]
  const tips = (w) => w.findAllComponents(LTooltip).map((t) => t.props('content'))

  it('renders one marker per location with escaped details', () => {
    const w = mountMap({ allLocations: LOCS })
    expect(markers(w)).toHaveLength(2)
    expect(tips(w)[0]).toContain('AST-1')
    expect(tips(w)[0]).toContain('&lt;i&gt;Laptop&lt;/i&gt;')
    expect(tips(w)[0]).toContain('asset_geolocation')
    expect(tips(w)[0]).toContain('HQ')
    expect(tips(w)[1]).toBe('')
  })

  it('omits the location line when an asset has no location name', () => {
    const w = mountMap({ allLocations: [{ ...LOCS[0], locationName: '' }] })
    expect(tips(w)[0]).not.toContain('asset_geolocation')
  })

  it('a fixed tooltip text replaces the asset details, escaped', () => {
    const w = mountMap({ allLocations: LOCS, tooltipData: '<script>' })
    expect(tips(w)).toEqual(['<strong>&lt;script&gt;</strong>', '<strong>&lt;script&gt;</strong>'])
  })

  it('has no tooltips when switched off', () => {
    expect(
      mountMap({ allLocations: LOCS, allowTooltip: false }).findComponent(LTooltip).exists()
    ).toBe(false)
  })

  it('opens the asset only when detail view is allowed', () => {
    const off = mountMap({ allLocations: LOCS })
    markers(off)[0].vm.$emit('click')
    expect(geo.push).not.toHaveBeenCalled()
    const on = mountMap({ allLocations: LOCS, allowAssetDetailView: true })
    markers(on)[1].vm.$emit('click')
    expect(geo.route).toHaveBeenCalledWith('asset', 'view', {
      params: { id: 2, assetType: 'asset_hardware' },
    })
    expect(geo.push).toHaveBeenCalledWith({ name: 'asset-view' })
  })
})

describe('map readiness', () => {
  it('fits the map to markers that have coordinates', () => {
    const w = mountMap({
      allLocations: [
        { id: 1, latLng: { lat: 1, lng: 2 } },
        { id: 2, latLng: { lat: 0, lng: 0 } },
        { id: 3, latLng: { lat: null, lng: null } },
      ],
    })
    map(w).vm.$emit('ready', mapObject)
    expect(mapObject.invalidateSize).toHaveBeenCalled()
    expect(mapObject.fitBounds).toHaveBeenCalledWith([[1, 2]], { padding: [50, 50], maxZoom: 15 })
  })

  it('does not fit when nothing can be placed or no map exists', () => {
    const w = mountMap({ allLocations: [{ id: 3, latLng: { lat: null, lng: null } }] })
    map(w).vm.$emit('ready', mapObject)
    map(w).vm.$emit('ready', undefined)
    expect(mapObject.fitBounds).not.toHaveBeenCalled()
  })

  it('adds no search control unless search is enabled', () => {
    const w = mountMap()
    map(w).vm.$emit('ready', mapObject)
    expect(mapObject.addControl).not.toHaveBeenCalled()
  })

  it('adds a search control and adopts the place the user picks', async () => {
    const w = mountMap({ allowSearch: true })
    map(w).vm.$emit('ready', mapObject)
    expect(geo.controls).toHaveLength(1)
    expect(mapObject.addControl).toHaveBeenCalledWith(geo.controls[0])
    expect(geo.controls[0].opts).toMatchObject({ maxMarkers: 1, autoClose: true })
    mapObject.handlers['geosearch/showlocation']({ location: { x: 73.8, y: 18.5, label: 'Pune' } })
    await flushPromises()
    expect(state(w).position).toEqual({ lat: 18.5, lng: 73.8 })
    expect(changes(w).length).toBeGreaterThan(0)
  })

  it('search needs a map object', () => {
    const w = mountMap({ allowSearch: true })
    map(w).vm.$emit('ready', undefined)
    expect(geo.controls).toHaveLength(0)
  })
})

describe('viewer position', () => {
  const stubGeolocation = (impl) =>
    vi.stubGlobal('navigator', { geolocation: { getCurrentPosition: impl } })

  it('centres on the viewer in selection mode when nothing is saved', () => {
    const get = vi.fn((ok) => ok({ coords: { latitude: 9, longitude: 10 } }))
    stubGeolocation(get)
    const w = mountMap({ allowLocationSelection: true })
    expect(get).toHaveBeenCalledWith(expect.any(Function), expect.any(Function), {
      enableHighAccuracy: true,
    })
    expect(state(w).center).toEqual([9, 10])
    expect(state(w).zoom).toBe(13)
  })

  it('also locates for search mode, and leaves read-only maps alone', () => {
    const get = vi.fn()
    stubGeolocation(get)
    mountMap({ allowSearch: true })
    expect(get).toHaveBeenCalledTimes(1)
    mountMap({})
    expect(get).toHaveBeenCalledTimes(1)
  })

  it('logs a denied location request', () => {
    stubGeolocation((ok, fail) => fail(new Error('denied')))
    mountMap({ allowLocationSelection: true })
    expect(console.error).toHaveBeenCalled()
  })

  it('copes with browsers that have no geolocation', () => {
    vi.stubGlobal('navigator', {})
    expect(() => mountMap({ allowLocationSelection: true })).not.toThrow()
  })
})

describe('container resize', () => {
  it('re-measures the map when its container resizes and stops on unmount', () => {
    let cb
    const disconnect = vi.fn()
    const observe = vi.fn()
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(fn) {
          cb = fn
        }
        observe(...a) {
          observe(...a)
        }
        disconnect() {
          disconnect()
        }
      }
    )
    const w = mountMap()
    expect(observe).toHaveBeenCalledWith(w.element)
    cb()
    expect(mapObject.invalidateSize).toHaveBeenCalled()
    w.unmount()
    wrappers = []
    expect(disconnect).toHaveBeenCalled()
  })

  it('works without ResizeObserver', () => {
    vi.stubGlobal('ResizeObserver', undefined)
    expect(() => mountMap()).not.toThrow()
  })
})
