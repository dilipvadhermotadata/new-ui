import BaseModule from '../baseModules'
import routes from './sla-routes'
import config from './config'

class SlaModule extends BaseModule {
  constructor() {
    super(config.name, config)
    this.routes = routes
  }
}

export default SlaModule
