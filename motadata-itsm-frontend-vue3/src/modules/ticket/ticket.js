import BaseModule from '../baseModules'
import routes from './ticket-routes'
import config from './config'

class TicketModule extends BaseModule {
  constructor() {
    super('ticket', config)
    this.routes = routes
  }
}

export default TicketModule
