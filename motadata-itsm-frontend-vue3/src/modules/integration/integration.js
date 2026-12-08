import BaseModule from '../baseModules'
import routes from './integration-routes'
import config from './config'

class IntegrationModule extends BaseModule {
  constructor() {
    super(config.name, config)
    this.routes = routes
  }
}

export default IntegrationModule
