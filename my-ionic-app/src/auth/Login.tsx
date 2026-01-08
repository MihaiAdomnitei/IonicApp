import React, { useContext, useState } from 'react';
import { Redirect } from 'react-router-dom';
import {
  IonButton,
  IonContent,
  IonHeader,
  IonInput,
  IonLoading,
  IonPage,
  IonTitle,
  IonToolbar,
  IonText,
  IonItem,
  IonLabel,
  IonCard,
  IonCardContent,
  IonCardHeader,
  IonCardTitle,
} from '@ionic/react';
import { AuthContext } from './AuthProvider';
import { getLogger } from '../core';
import './Login.css';

const log = getLogger('Login');

export const Login: React.FC = () => {
  const { isAuthenticated, isAuthenticating, login, authenticationError } = useContext(AuthContext);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  log('render');

  const handleLogin = () => {
    log('handleLogin...');
    login?.(username, password);
  };

  if (isAuthenticated) {
    return <Redirect to={{ pathname: '/cars' }} />;
  }

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar color="primary">
          <IonTitle>Login - Garaj App</IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent className="login-content">
        <div className="login-container">
          <div className="login-logo">
            <span className="garage-icon-large">🏁</span>
            <h1>Garajul Meu</h1>
            <p>Gestionează-ți mașinile cu ușurință</p>
          </div>

          <IonCard className="login-card">
            <IonCardHeader>
              <IonCardTitle>Autentificare</IonCardTitle>
            </IonCardHeader>
            <IonCardContent>
              <IonItem className="login-input">
                <IonLabel position="floating">Nume utilizator</IonLabel>
                <IonInput
                  type="text"
                  value={username}
                  onIonChange={(e) => setUsername(e.detail.value || '')}
                  onKeyPress={(e) => {
                    if (e.key === 'Enter') {
                      handleLogin();
                    }
                  }}
                />
              </IonItem>

              <IonItem className="login-input">
                <IonLabel position="floating">Parolă</IonLabel>
                <IonInput
                  type="password"
                  value={password}
                  onIonChange={(e) => setPassword(e.detail.value || '')}
                  onKeyPress={(e) => {
                    if (e.key === 'Enter') {
                      handleLogin();
                    }
                  }}
                />
              </IonItem>

              {authenticationError && (
                <IonText color="danger" className="error-text">
                  <p>
                    {typeof authenticationError === 'string' 
                      ? authenticationError 
                      : 'Autentificare eșuată. Verifică datele și încearcă din nou.'}
                  </p>
                </IonText>
              )}

              <IonButton
                expand="block"
                onClick={handleLogin}
                disabled={!username || !password}
                className="login-button"
              >
                Autentificare
              </IonButton>

              <div className="demo-credentials">
                <IonText color="medium">
                  <p><strong>Conturi demo:</strong></p>
                  <p>user1 / user1</p>
                  <p>user2 / user2</p>
                </IonText>
              </div>
            </IonCardContent>
          </IonCard>
        </div>

        <IonLoading isOpen={isAuthenticating} message="Se autentifică..." />
      </IonContent>
    </IonPage>
  );
};




