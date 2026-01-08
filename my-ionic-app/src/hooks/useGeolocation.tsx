import { Geolocation } from '@capacitor/geolocation';
import { Capacitor } from '@capacitor/core';
import { useState } from 'react';
import { getLogger } from '../core';

const log = getLogger('useGeolocation');

export interface LocationCoordinates {
  latitude: number;
  longitude: number;
}

export function useGeolocation() {
  const [location, setLocation] = useState<LocationCoordinates>();
  const [error, setError] = useState<string>();
  const isNativePlatform = Capacitor.isNativePlatform();

  const getCurrentPosition = async (): Promise<LocationCoordinates | undefined> => {
    try {
      // For web, use browser Geolocation API
      if (!isNativePlatform) {
        return await getCurrentPositionWeb();
      }

      const position = await Geolocation.getCurrentPosition({
        enableHighAccuracy: true,
        timeout: 10000,
      });

      const coords: LocationCoordinates = {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
      };

      setLocation(coords);
      return coords;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to get location';
      log('Error getting location:', err);
      setError(errorMessage);
      return undefined;
    }
  };

  // Web fallback using browser Geolocation API
  const getCurrentPositionWeb = (): Promise<LocationCoordinates> => {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('Geolocation is not supported by your browser'));
        return;
      }

      navigator.geolocation.getCurrentPosition(
        (position) => {
          const coords: LocationCoordinates = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          };
          setLocation(coords);
          log('Web location obtained:', coords);
          resolve(coords);
        },
        (error) => {
          let message = 'Failed to get location';
          switch (error.code) {
            case error.PERMISSION_DENIED:
              message = 'Location permission denied. Please allow location access in your browser.';
              break;
            case error.POSITION_UNAVAILABLE:
              message = 'Location information is unavailable.';
              break;
            case error.TIMEOUT:
              message = 'Location request timed out.';
              break;
          }
          log('Web geolocation error:', message);
          setError(message);
          reject(new Error(message));
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 0,
        }
      );
    });
  };

  const watchPosition = (callback: (position: LocationCoordinates) => void) => {
    if (!isNativePlatform) {
      // Web fallback
      if (!navigator.geolocation) {
        setError('Geolocation is not supported by your browser');
        return 'unsupported';
      }

      const watchId = navigator.geolocation.watchPosition(
        (position) => {
          const coords: LocationCoordinates = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          };
          setLocation(coords);
          callback(coords);
        },
        (error) => {
          log('Error watching position:', error);
          setError(error.message);
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 0,
        }
      );

      return watchId.toString();
    }

    const watchId = Geolocation.watchPosition(
      {
        enableHighAccuracy: true,
        timeout: 10000,
      },
      (position, err) => {
        if (err) {
          log('Error watching position:', err);
          setError(err.message);
        } else if (position) {
          const coords: LocationCoordinates = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          };
          setLocation(coords);
          callback(coords);
        }
      }
    );

    return watchId;
  };

  const clearWatch = async (watchId: string) => {
    if (!isNativePlatform) {
      // Web fallback
      if (watchId !== 'unsupported') {
        navigator.geolocation.clearWatch(parseInt(watchId));
      }
      return;
    }

    await Geolocation.clearWatch({ id: watchId });
  };

  return {
    location,
    error,
    getCurrentPosition,
    watchPosition,
    clearWatch,
  };
}
