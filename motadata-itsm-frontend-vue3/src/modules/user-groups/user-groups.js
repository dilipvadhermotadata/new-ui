import BaseModule from '../baseModules'
import routes from './user-groups-routes'
import config from './config'

class UserGroupsModule extends BaseModule {
  constructor() {
    super(config.name, config)
    this.routes = routes
  }
}

export default UserGroupsModule
