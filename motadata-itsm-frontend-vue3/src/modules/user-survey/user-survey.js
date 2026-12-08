import BaseModule from '../baseModules'
import routes from './user-survey-routes'
import config from './config'

class UserSurveyModule extends BaseModule {
  constructor() {
    super(config.name, config)
    this.routes = routes
  }
}

export default UserSurveyModule
