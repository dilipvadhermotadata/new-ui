import BaseModule from '../baseModules'
import routes from './users-routes'
import config from './config'

class UsersModule extends BaseModule {
  constructor() {
    super(config.name, config)
    this.routes = routes
  }
}

export default UsersModule
