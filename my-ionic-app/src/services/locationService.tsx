import { Geolocation } from '@capacitor/geolocation';
import { getLogger } from '../core';
import { Location } from '../todo/ItemProps';

const log = getLogger('LocationService');

/**
 * Get current device location
 */
export const getCurrentLocation = async (): Promise<Location> => {
  try {
    const position = await Geolocation.getCurrentPosition({
      enableHighAccuracy: true,
      timeout: 10000,
    });

    const location: Location = {
      latitude: position.coords.latitude,
      longitude: position.coords.longitude,
    };

    log('Current location retrieved', location);
    return location;
  } catch (error) {
    log('Error getting current location', error);
    throw error;
  }
};

/**
 * Request location permissions
 */
export const requestLocationPermissions = async (): Promise<boolean> => {
  try {
    const status = await Geolocation.requestPermissions();
    log('Location permissions status', status);
    return status.location === 'granted';
  } catch (error) {
    log('Error requesting location permissions', error);
    return false;
  }
};

/**
 * Check if location permissions are granted
 */
export const checkLocationPermissions = async (): Promise<boolean> => {
  try {
    const status = await Geolocation.checkPermissions();
    log('Location permissions check', status);
    return status.location === 'granted';
  } catch (error) {
    log('Error checking location permissions', error);
    return false;
  }
};

/**
 * Reverse geocode - get address from coordinates
 * Note: This is a simple implementation. For production, use a geocoding service like Google Maps Geocoding API
 */
export const reverseGeocode = async (location: Location): Promise<string> => {
  try {
    // Using Nominatim (OpenStreetMap) for reverse geocoding (free, no API key required)
    const response = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${location.latitude}&lon=${location.longitude}&zoom=18&addressdetails=1`
    );
    const data = await response.json();
    
    if (data.address) {
      const address = [
        data.address.road,
        data.address.city || data.address.town || data.address.village,
        data.address.country,
      ].filter(Boolean).join(', ');
      
      log('Reverse geocoded address', { location, address });
      return address;
    }
    
    return `${location.latitude.toFixed(6)}, ${location.longitude.toFixed(6)}`;
  } catch (error) {
    log('Error reverse geocoding', error);
    return `${location.latitude.toFixed(6)}, ${location.longitude.toFixed(6)}`;
  }
};

