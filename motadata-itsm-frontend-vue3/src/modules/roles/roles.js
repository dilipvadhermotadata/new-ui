import BaseModule from '../baseModules'
import routes from './roles-routes'
import config from './config'

class RolesModule extends BaseModule {
  constructor() {
    super(config.name, config)
    this.routes = routes
  }
}

export default RolesModule
