import React, { useCallback, useEffect, useState } from 'react';
import PropTypes from 'prop-types';
import { getLogger } from '../core';
import axios from 'axios';

const log = getLogger('AuthProvider');

const baseUrl = 'localhost:3000';
const authUrl = `http://${baseUrl}/auth`;

export interface AuthState {
  authenticationError: Error | null;
  isAuthenticated: boolean;
  isAuthenticating: boolean;
  login?: (username?: string, password?: string) => void;
  logout?: () => void;
  pendingAuthentication?: boolean;
  username?: string;
  password?: string;
  token: string;
}

const initialState: AuthState = {
  isAuthenticated: false,
  isAuthenticating: false,
  authenticationError: null,
  pendingAuthentication: false,
  token: '',
};

export const AuthContext = React.createContext<AuthState>(initialState);

interface AuthProviderProps {
  children: PropTypes.ReactNodeLike;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [state, setState] = useState<AuthState>(initialState);
  const { isAuthenticated, isAuthenticating, authenticationError, pendingAuthentication, token } = state;

  const login = useCallback<(username?: string, password?: string) => void>(loginCallback, []);
  const logout = useCallback<() => void>(logoutCallback, []);

  useEffect(authenticationEffect, [pendingAuthentication]);

  const value = { isAuthenticated, login, logout, isAuthenticating, authenticationError, token };

  log('render');

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );

  function loginCallback(username?: string, password?: string): void {
    log('login');
    setState({
      ...state,
      pendingAuthentication: true,
      username,
      password
    });
  }

  function logoutCallback(): void {
    log('logout');
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setState({
      ...state,
      isAuthenticated: false,
      token: '',
    });
  }

  function authenticationEffect() {
    let canceled = false;
    authenticate();
    return () => {
      canceled = true;
    }

    async function authenticate() {
      // Check if token exists in localStorage on mount
      const storedToken = localStorage.getItem('token');
      
      if (storedToken && !pendingAuthentication) {
        log('Found stored token, authenticating...');
        setState({
          ...state,
          token: storedToken,
          isAuthenticated: true,
          pendingAuthentication: false,
        });
        return;
      }

      if (!pendingAuthentication) {
        log('authenticate, !pendingAuthentication, return');
        return;
      }

      try {
        log('authenticate...');
        setState({
          ...state,
          isAuthenticating: true,
        });

        const { username, password } = state;
        const response = await axios.post(`${authUrl}/login`, { username, password });
        const { token, user } = response.data;

        if (canceled) {
          return;
        }

        log('authenticate succeeded');
        
        // Store token and user in localStorage
        localStorage.setItem('token', token);
        localStorage.setItem('user', JSON.stringify(user));

        setState({
          ...state,
          token,
          isAuthenticated: true,
          pendingAuthentication: false,
          isAuthenticating: false,
        });
      } catch (error: any) {
        if (canceled) {
          return;
        }
        
        log('authenticate failed');
        setState({
          ...state,
          authenticationError: error.response?.data?.error || error,
          pendingAuthentication: false,
          isAuthenticating: false,
        });
      }
    }
  }
};




