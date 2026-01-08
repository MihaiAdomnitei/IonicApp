import { Redirect, Route } from 'react-router-dom';
import { IonApp, IonRouterOutlet, setupIonicReact } from '@ionic/react';
import { IonReactRouter } from '@ionic/react-router';

/* Core CSS required for Ionic components to work properly */
import '@ionic/react/css/core.css';

/* Basic CSS for apps built with Ionic */
import '@ionic/react/css/normalize.css';
import '@ionic/react/css/structure.css';
import '@ionic/react/css/typography.css';

/* Optional CSS utils that can be commented out */
import '@ionic/react/css/padding.css';
import '@ionic/react/css/float-elements.css';
import '@ionic/react/css/text-alignment.css';
import '@ionic/react/css/text-transformation.css';
import '@ionic/react/css/flex-utils.css';
import '@ionic/react/css/display.css';

/* Leaflet CSS for maps */
import 'leaflet/dist/leaflet.css';

/* Theme variables */
import './theme/variables.css';
import './theme/animations.css';

import { CarEdit, CarList } from './todo';
import { ItemProvider } from './todo/ItemProvider';
import { AuthProvider, Login, PrivateRoute } from './auth';
import { customPageTransition } from './utils/animations';

setupIonicReact({
  navAnimation: customPageTransition,
});

const App: React.FC = () => (
  <IonApp>
    <AuthProvider>
      <IonReactRouter>
        <IonRouterOutlet>
          <Route path="/login" component={Login} exact={true} />
          <ItemProvider>
            <PrivateRoute path="/cars" component={CarList} exact={true} />
            <PrivateRoute path="/car" component={CarEdit} exact={true} />
            <PrivateRoute path="/car/:id" component={CarEdit} exact={true} />
          </ItemProvider>
          <Route exact path="/" render={() => <Redirect to="/login" />} />
        </IonRouterOutlet>
      </IonReactRouter>
    </AuthProvider>
  </IonApp>
);

export default App;
