import BaseModule from '../baseModules'
import routes from './access-scope-routes'
import config from './config'

class AccessScopeModule extends BaseModule {
  constructor() {
    super(config.name, config)
    this.routes = routes
  }
}

export default AccessScopeModule
