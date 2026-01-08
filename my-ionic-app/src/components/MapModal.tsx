import React, { useEffect, useRef, useState } from 'react';
import {
  IonModal,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonButtons,
  IonButton,
  IonContent,
  IonText,
  IonSpinner,
} from '@ionic/react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import './MapModal.css';
import { getLogger } from '../core';

const log = getLogger('MapModal');

interface MapModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLocationSelect?: (lat: number, lng: number) => void;
  initialLat?: number;
  initialLng?: number;
  readOnly?: boolean;
}

// Fix Leaflet default marker icon issue
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

const MapModal: React.FC<MapModalProps> = ({
  isOpen,
  onClose,
  onLocationSelect,
  initialLat = 46.7712,
  initialLng = 23.6236,
  readOnly = false,
}) => {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const [selectedLocation, setSelectedLocation] = useState({ lat: initialLat, lng: initialLng });
  const [isMapReady, setIsMapReady] = useState(false);
  const [mapError, setMapError] = useState<string | null>(null);

  // Initialize map when modal opens
  useEffect(() => {
    if (isOpen && mapRef.current && !mapInstanceRef.current) {
      log('Modal opened, initializing map...');

      // Wait for modal animation to complete
      const timer = setTimeout(() => {
        initMap();
      }, 600); // Increased delay for modal animation

      return () => clearTimeout(timer);
    }
  }, [isOpen, initialLat, initialLng]);

  // Update location when props change
  useEffect(() => {
    setSelectedLocation({ lat: initialLat, lng: initialLng });
  }, [initialLat, initialLng]);

  // Cleanup map when modal closes
  useEffect(() => {
    if (!isOpen && mapInstanceRef.current) {
      log('Cleaning up map...');
      try {
        mapInstanceRef.current.remove();
      } catch (e) {
        log('Error cleaning up map:', e);
      }
      mapInstanceRef.current = null;
      markerRef.current = null;
      setIsMapReady(false);
    }
  }, [isOpen]);

  const initMap = () => {
    if (!mapRef.current) {
      log('Map container not ready');
      setMapError('Container-ul hărții nu este pregătit');
      return;
    }

    try {
      log('Initializing Leaflet map...');
      setMapError(null);
      setIsMapReady(false);

      // Create map instance with specific options
      const map = L.map(mapRef.current, {
        center: [initialLat, initialLng],
        zoom: 13,
        zoomControl: true,
        scrollWheelZoom: true,
        doubleClickZoom: true,
        touchZoom: true,
      });

      // Add OpenStreetMap tile layer
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors',
        maxZoom: 19,
      }).addTo(map);

      mapInstanceRef.current = map;

      // Wait for map to fully load
      map.whenReady(() => {
        log('Map is ready');

        // Create marker
        const marker = L.marker([initialLat, initialLng], {
          draggable: !readOnly,
          title: readOnly ? 'Locație mașină' : 'Trageți pentru a muta pin-ul',
        }).addTo(map);

        markerRef.current = marker;
        setIsMapReady(true);

        if (!readOnly) {
          // Add click listener to map
          map.on('click', (e: L.LeafletMouseEvent) => {
            const { lat, lng } = e.latlng;
            log('Map clicked:', { lat, lng });

            if (markerRef.current) {
              markerRef.current.setLatLng(e.latlng);
              setSelectedLocation({ lat, lng });
            }
          });

          // Add drag listener to marker
          marker.on('dragend', () => {
            const position = marker.getLatLng();
            log('Marker dragged:', position);
            setSelectedLocation({ lat: position.lat, lng: position.lng });
          });
        }

        // Recalculate size after initialization
        setTimeout(() => {
          map.invalidateSize();
        }, 200);
      });

    } catch (error) {
      log('Error initializing map:', error);
      setMapError('Eroare la inițializarea hărții: ' + (error as Error).message);
      setIsMapReady(false);
    }
  };

  const handleSave = () => {
    if (onLocationSelect) {
      log('Saving location:', selectedLocation);
      onLocationSelect(selectedLocation.lat, selectedLocation.lng);
    }
    onClose();
  };

  const handleClose = () => {
    log('Closing map modal');
    onClose();
  };

  const handleRecenter = () => {
    if (mapInstanceRef.current && markerRef.current) {
      const position = markerRef.current.getLatLng();
      mapInstanceRef.current.setView(position, 15, { animate: true });
    }
  };

  return (
    <IonModal
      isOpen={isOpen}
      onDidDismiss={handleClose}
      onDidPresent={() => {
        // Force map initialization after modal is fully presented
        if (mapRef.current && !mapInstanceRef.current) {
          log('Modal presented, initializing map now...');
          setTimeout(() => {
            initMap();
          }, 100);
        }
      }}
    >
      <IonHeader>
        <IonToolbar>
          <IonTitle>{readOnly ? '📍 Locație Mașină' : '📍 Selectează Locația'}</IonTitle>
          <IonButtons slot="start">
            <IonButton onClick={handleClose}>
              Închide
            </IonButton>
          </IonButtons>
          {!readOnly && (
            <IonButtons slot="end">
              <IonButton strong onClick={handleSave} color="primary">
                Salvează
              </IonButton>
            </IonButtons>
          )}
        </IonToolbar>
      </IonHeader>
      <IonContent fullscreen className="ion-padding">
        {/* Map Container */}
        <div
          ref={mapRef}
          id="map-container"
          style={{
            width: '100%',
            height: '100%',
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            zIndex: 1,
          }}
        />

        {/* Loading Indicator */}
        {!isMapReady && !mapError && (
          <div style={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            background: 'white',
            padding: '20px',
            borderRadius: '12px',
            boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '10px',
            zIndex: 2000
          }}>
            <IonSpinner name="crescent" color="primary" />
            <IonText>
              <p style={{ margin: 0 }}>Se încarcă harta...</p>
            </IonText>
          </div>
        )}

        {/* Error Message */}
        {mapError && (
          <div style={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            background: 'white',
            padding: '20px',
            borderRadius: '12px',
            boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
            textAlign: 'center',
            maxWidth: '80%',
            zIndex: 2000
          }}>
            <div style={{ fontSize: '48px', marginBottom: '10px' }}>⚠️</div>
            <IonText color="danger">
              <p style={{ margin: 0, marginBottom: '10px' }}>{mapError}</p>
            </IonText>
            <IonButton size="small" onClick={() => {
              setMapError(null);
              initMap();
            }}>
              Încearcă din nou
            </IonButton>
          </div>
        )}

        {/* Instructions & Info Panel */}
        {!readOnly && isMapReady && (
          <div style={{
            position: 'absolute',
            bottom: 20,
            left: 20,
            right: 20,
            background: 'white',
            padding: 15,
            borderRadius: 12,
            boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
            zIndex: 1000
          }}>
            <IonText>
              <p style={{ margin: '0 0 10px 0', fontSize: '14px', fontWeight: 'bold', color: '#333' }}>
                💡 Cum să folosești:
              </p>
              <ul style={{ margin: 0, paddingLeft: '20px', fontSize: '13px', color: '#666' }}>
                <li>Apasă oriunde pe hartă pentru a plasa pin-ul</li>
                <li>Trage pin-ul pentru a-l muta</li>
              </ul>
              <div style={{
                marginTop: '10px',
                padding: '10px',
                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                borderRadius: '8px'
              }}>
                <p style={{ margin: 0, fontSize: '13px', color: 'white' }}>
                  <strong>📌 Locație selectată:</strong><br />
                  <span style={{ fontSize: '12px' }}>
                    Lat: {selectedLocation.lat.toFixed(6)}, Lng: {selectedLocation.lng.toFixed(6)}
                  </span>
                </p>
              </div>
            </IonText>

            <IonButton
              expand="block"
              size="small"
              fill="outline"
              onClick={handleRecenter}
              style={{ marginTop: '10px' }}
            >
              🎯 Centrează pe Pin
            </IonButton>
          </div>
        )}

        {/* Read-only info panel */}
        {readOnly && isMapReady && (
          <div style={{
            position: 'absolute',
            bottom: 20,
            left: 20,
            right: 20,
            background: 'white',
            padding: 15,
            borderRadius: 12,
            boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
            zIndex: 1000
          }}>
            <IonText>
              <p style={{ margin: 0, fontSize: '14px' }}>
                <strong>📍 Locația mașinii:</strong><br />
                <span style={{ color: '#666', fontSize: '13px' }}>
                  Lat: {selectedLocation.lat.toFixed(6)}, Lng: {selectedLocation.lng.toFixed(6)}
                </span>
              </p>
            </IonText>

            <IonButton
              expand="block"
              size="small"
              fill="outline"
              onClick={handleRecenter}
              style={{ marginTop: '10px' }}
            >
              🎯 Centrează
            </IonButton>
          </div>
        )}
      </IonContent>
    </IonModal>
  );
};

export default MapModal;
