import { describe, it, expect } from 'vitest'
import TicketModule from '../../ticket.js'

describe('TicketModule', () => {
  let ticketModule

  beforeEach(() => {
    ticketModule = new TicketModule()
  })

  it('creates an instance of TicketModule', () => {
    expect(ticketModule).toBeDefined()
  })

  it('has name "ticket"', () => {
    expect(ticketModule.getName()).toBe('ticket')
  })

  it('has correct config', () => {
    const config = ticketModule.getConfig()
    expect(config.name).toBe('ticket')
    expect(config.translationKey).toBe('ticket-module')
    expect(config.routePrefix).toBe('t')
    expect(config.routeNamePrefix).toBe('ticket')
  })

  it('has translationKey "ticket-module"', () => {
    expect(ticketModule.getTranslationKey()).toBe('ticket-module')
  })

  it('has routePrefix "t"', () => {
    expect(ticketModule.getRoutePrefix()).toBe('t')
  })

  it('has routeNamePrefix "ticket"', () => {
    expect(ticketModule.getRouteNamePrefix()).toBe('ticket')
  })

  it('has routes array from ticket-routes', () => {
    const routes = ticketModule.getRoutes()
    expect(Array.isArray(routes)).toBe(true)
    expect(routes).toHaveLength(1)
    expect(routes[0].path).toBe('/t/:ticketType')
  })

  it('getRoute builds namespaced route', () => {
    const route = ticketModule.getRoute('create')
    expect(route).toEqual({ name: 'ticket.create' })
  })

  it('getRoute with no routeName returns base name', () => {
    const route = ticketModule.getRoute('')
    expect(route).toEqual({ name: 'ticket' })
  })

  it('getRoute passes routeArgs through', () => {
    const route = ticketModule.getRoute('view', { params: { id: 1 } })
    expect(route).toEqual({
      name: 'ticket.view',
      params: { id: 1 },
    })
  })
})
