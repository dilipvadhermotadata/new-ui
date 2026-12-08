import BaseModule from '../baseModules'
import routes from './auto-ticket-create-routes'
import config from './config'

class AutoTicketCreateModule extends BaseModule {
  constructor() {
    super(config.name, config)
    this.routes = routes
  }
}

export default AutoTicketCreateModule
