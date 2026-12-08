import BaseModule from '../baseModules'
import routes from './status-routes'
import config from './config'

class StatusModule extends BaseModule {
  constructor() {
    super(config.name, config)
    this.routes = routes
  }
}

export default StatusModule
