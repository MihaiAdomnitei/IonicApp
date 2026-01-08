import { useEffect, useState } from 'react';
import { Network } from '@capacitor/network';
import { getLogger } from '../core';

const log = getLogger('useNetwork');

export interface NetworkStatus {
  connected: boolean;
  connectionType: string;
}

export const useNetwork = () => {
  const [networkStatus, setNetworkStatus] = useState<NetworkStatus>({
    connected: true,
    connectionType: 'unknown',
  });

  useEffect(() => {
    let handler: any;
    
    const initNetwork = async () => {
      // Get initial network status
      try {
        const status = await Network.getStatus();
        log('Initial network status:', status);
        setNetworkStatus({
          connected: status.connected,
          connectionType: status.connectionType,
        });

        // Listen for network status changes
        handler = Network.addListener('networkStatusChange', (status) => {
          log('Network status changed:', status);
          setNetworkStatus({
            connected: status.connected,
            connectionType: status.connectionType,
          });
        });
      } catch (error) {
        log('Error initializing network:', error);
        // Fallback to browser API
        setNetworkStatus({
          connected: navigator.onLine,
          connectionType: 'unknown',
        });

        const updateOnlineStatus = () => {
          setNetworkStatus({
            connected: navigator.onLine,
            connectionType: 'unknown',
          });
        };

        window.addEventListener('online', updateOnlineStatus);
        window.addEventListener('offline', updateOnlineStatus);

        return () => {
          window.removeEventListener('online', updateOnlineStatus);
          window.removeEventListener('offline', updateOnlineStatus);
        };
      }
    };

    initNetwork();

    return () => {
      handler?.remove();
    };
  }, []);

  return networkStatus;
};




