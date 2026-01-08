import React, { useCallback, useContext, useEffect, useState } from 'react';
import {
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonInput,
  IonLoading,
  IonPage,
  IonTitle,
  IonToolbar,
  IonSelect,
  IonSelectOption,
  IonItem,
  IonLabel,
  IonActionSheet,
  IonIcon,
  IonImg,
  IonCard,
  IonCardContent,
  IonText,
} from '@ionic/react';
import { camera, image, map, location as locationIcon, trash } from 'ionicons/icons';
import { getLogger } from '../core';
import { ItemContext } from './ItemProvider';
import { RouteComponentProps } from 'react-router';
import { CarProps, Location } from './ItemProps';
import { useCamera } from '../hooks/useCamera';
import { useGeolocation } from '../hooks/useGeolocation';
import { MapModal } from '../components';

const log = getLogger('CarEdit');

interface CarEditProps extends RouteComponentProps<{
  id?: string;
}> {}

const CarEdit: React.FC<CarEditProps> = ({ history, match }) => {
  const { items, saving, savingError, saveItem } = useContext(ItemContext);
  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [year, setYear] = useState('');
  const [price, setPrice] = useState('');
  const [mileage, setMileage] = useState('');
  const [fuelType, setFuelType] = useState('');
  const [transmission, setTransmission] = useState('');
  const [color, setColor] = useState('');
  const [car, setCar] = useState<CarProps>();
  const [photoPath, setPhotoPath] = useState<string>();
  const [photoWebPath, setPhotoWebPath] = useState<string>();
  const [carLocation, setCarLocation] = useState<Location>();
  const [showPhotoActionSheet, setShowPhotoActionSheet] = useState(false);
  const [showMapModal, setShowMapModal] = useState(false);

  const { takePhoto, pickPhoto, loadPhoto, deletePhoto } = useCamera();
  const { getCurrentPosition } = useGeolocation();

  useEffect(() => {
    log('useEffect');
    const routeId = match.params.id || '';
    const car = items?.find(it => it.id === routeId);
    setCar(car);
    if (car) {
      setBrand(car.brand);
      setModel(car.model);
      setYear(car.year.toString());
      setPrice(car.price.toString());
      setMileage(car.mileage.toString());
      setFuelType(car.fuelType);
      setTransmission(car.transmission);
      setColor(car.color);
      setPhotoPath(car.photoPath);
      setCarLocation(car.location);

      if (car.photoPath) {
        loadPhoto(car.photoPath).then(webPath => {
          if (webPath) setPhotoWebPath(webPath);
        });
      }
    }
  }, [match.params.id, items]);
  
  const handleTakePhoto = async () => {
    const photo = await takePhoto();
    if (photo) {
      setPhotoPath(photo.filepath);
      setPhotoWebPath(photo.webviewPath);
    }
  };

  const handlePickPhoto = async () => {
    const photo = await pickPhoto();
    if (photo) {
      setPhotoPath(photo.filepath);
      setPhotoWebPath(photo.webviewPath);
    }
  };

  const handleDeletePhoto = async () => {
    if (photoPath) {
      await deletePhoto(photoPath);
      setPhotoPath(undefined);
      setPhotoWebPath(undefined);
    }
  };

  const handleGetCurrentLocation = async () => {
    const position = await getCurrentPosition();
    if (position) {
      setCarLocation({
        latitude: position.latitude,
        longitude: position.longitude,
      });
    }
  };

  const handleLocationSelect = (lat: number, lng: number) => {
    setCarLocation({
      latitude: lat,
      longitude: lng,
    });
  };

  const handleSave = useCallback(() => {
    // Validate required fields
    if (!brand || !brand.trim()) {
      log('Save failed: Brand is required');
      return;
    }

    if (!model || !model.trim()) {
      log('Save failed: Model is required');
      return;
    }

    const editedCar = car ? {
      ...car,
      brand: brand.trim(),
      model: model.trim(),
      year: parseInt(year) || 2020,
      price: parseFloat(price) || 0,
      mileage: parseInt(mileage) || 0,
      fuelType: fuelType || 'Benzină',
      transmission: transmission || 'Manuală',
      color: color.trim() || 'Alb',
      photoPath,
      location: carLocation,
    } : {
      brand: brand.trim(),
      model: model.trim(),
      year: parseInt(year) || 2020,
      price: parseFloat(price) || 0,
      mileage: parseInt(mileage) || 0,
      fuelType: fuelType || 'Benzină',
      transmission: transmission || 'Manuală',
      color: color.trim() || 'Alb',
      sold: false,
      date: new Date(),
      photoPath,
      location: carLocation,
    };

    log('Saving car:', editedCar);
    saveItem && saveItem(editedCar).then(() => history.goBack());
  }, [car, saveItem, brand, model, year, price, mileage, fuelType, transmission, color, photoPath, carLocation, history]);

  log('render');
  return (
    <IonPage>
      <IonHeader>
        <IonToolbar className="slide-in-right">
          <IonTitle>Editare Mașină</IonTitle>
          <IonButtons slot="end">
            <IonButton onClick={handleSave} className="modal-button-hover">
              Salvează
            </IonButton>
          </IonButtons>
        </IonToolbar>
      </IonHeader>
      <IonContent>
        {/* Photo Section with Animation */}
        <IonCard className="photo-modal-animation modal-card-stagger-1">
          <IonCardContent>
            <IonText>
              <h2 style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span className="float-animation">📸</span>
                Fotografie
              </h2>
            </IonText>
            {photoWebPath ? (
              <div style={{ position: 'relative' }} className="scale-in">
                <IonImg
                  src={photoWebPath}
                  style={{
                    maxHeight: '300px',
                    objectFit: 'cover',
                    borderRadius: '12px',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
                  }}
                  className="wobble-animation"
                />
                <IonButton
                  color="danger"
                  size="small"
                  style={{
                    position: 'absolute',
                    top: 10,
                    right: 10,
                    borderRadius: '50%',
                    width: '40px',
                    height: '40px'
                  }}
                  onClick={handleDeletePhoto}
                  className="shake-animation modal-button-hover"
                >
                  <IonIcon icon={trash} />
                </IonButton>
              </div>
            ) : (
              <div style={{
                textAlign: 'center',
                padding: '40px 20px',
                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                borderRadius: '12px',
                border: '2px dashed rgba(255,255,255,0.3)'
              }} className="pulse-animation">
                <div className="float-animation" style={{ fontSize: '48px', marginBottom: '10px' }}>
                  📷
                </div>
                <IonText style={{ color: 'white' }}>
                  <p>Nicio fotografie adăugată</p>
                </IonText>
              </div>
            )}
            <IonButton
              expand="block"
              onClick={() => setShowPhotoActionSheet(true)}
              style={{ marginTop: '15px' }}
              className="bounce-animation modal-button-hover modal-button-ripple"
            >
              <IonIcon icon={camera} slot="start" />
              {photoWebPath ? 'Schimbă Fotografia' : 'Adaugă Fotografie'}
            </IonButton>
          </IonCardContent>
        </IonCard>

        {/* Location Section with Animation */}
        <IonCard className="modal-card-stagger-2">
          <IonCardContent>
            <IonText>
              <h2 style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span className="rotate-animation" style={{ display: 'inline-block' }}>📍</span>
                Locație
              </h2>
            </IonText>
            {carLocation ? (
              <div style={{
                padding: '15px',
                background: 'linear-gradient(135deg, #11998e 0%, #38ef7d 100%)',
                borderRadius: '12px',
                marginBottom: '10px',
                color: 'white'
              }} className="fade-in-up">
                <IonText style={{ color: 'white' }}>
                  <p style={{ margin: '5px 0' }}><strong>📌 Coordonate:</strong></p>
                  <p style={{ margin: '5px 0' }}>Latitudine: {carLocation.latitude.toFixed(6)}</p>
                  <p style={{ margin: '5px 0' }}>Longitudine: {carLocation.longitude.toFixed(6)}</p>
                  {carLocation.address && <p style={{ margin: '5px 0' }}><strong>Adresă:</strong> {carLocation.address}</p>}
                </IonText>
              </div>
            ) : (
              <div style={{
                textAlign: 'center',
                padding: '30px 20px',
                background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
                borderRadius: '12px',
                marginBottom: '10px'
              }} className="pulse-animation">
                <div className="float-animation" style={{ fontSize: '48px', marginBottom: '10px' }}>
                  🗺️
                </div>
                <IonText style={{ color: 'white' }}>
                  <p>Nicio locație adăugată</p>
                </IonText>
              </div>
            )}
            <IonButton
              expand="block"
              onClick={handleGetCurrentLocation}
              className="modal-button-hover modal-button-ripple"
              style={{ marginBottom: '10px' }}
            >
              <IonIcon icon={locationIcon} slot="start" />
              Folosește Locația Curentă
            </IonButton>
            <IonButton
              expand="block"
              fill="outline"
              onClick={() => setShowMapModal(true)}
              className="modal-button-hover wobble-animation"
            >
              <IonIcon icon={map} slot="start" />
              {carLocation ? 'Vezi pe Hartă' : 'Selectează pe Hartă'}
            </IonButton>
          </IonCardContent>
        </IonCard>

        {/* Car Details with Stagger Animation */}
        <div className="modal-card-stagger-3">
          <IonItem className="fade-in-up">
            <IonLabel position="stacked">Marca</IonLabel>
            <IonInput value={brand} onIonChange={e => setBrand(e.detail.value || '')} />
          </IonItem>

          <IonItem className="fade-in-up" style={{ animationDelay: '0.05s' }}>
            <IonLabel position="stacked">Model</IonLabel>
            <IonInput value={model} onIonChange={e => setModel(e.detail.value || '')} />
          </IonItem>

          <IonItem className="fade-in-up" style={{ animationDelay: '0.1s' }}>
            <IonLabel position="stacked">An</IonLabel>
            <IonInput value={year} onIonChange={e => setYear(e.detail.value || '')} />
          </IonItem>

          <IonItem className="fade-in-up" style={{ animationDelay: '0.15s' }}>
            <IonLabel position="stacked">Preț (€)</IonLabel>
            <IonInput value={price} onIonChange={e => setPrice(e.detail.value || '')} />
          </IonItem>

          <IonItem className="fade-in-up" style={{ animationDelay: '0.2s' }}>
            <IonLabel position="stacked">Kilometraj</IonLabel>
            <IonInput value={mileage} onIonChange={e => setMileage(e.detail.value || '')} />
          </IonItem>

          <IonItem className="fade-in-up" style={{ animationDelay: '0.25s' }}>
            <IonLabel position="stacked">Tip Combustibil</IonLabel>
            <IonSelect value={fuelType} onIonChange={e => setFuelType(e.detail.value)}>
              <IonSelectOption value="Benzină">Benzină</IonSelectOption>
              <IonSelectOption value="Motorină">Motorină</IonSelectOption>
              <IonSelectOption value="Hibrid">Hibrid</IonSelectOption>
              <IonSelectOption value="Electric">Electric</IonSelectOption>
              <IonSelectOption value="GPL">GPL</IonSelectOption>
            </IonSelect>
          </IonItem>

          <IonItem className="fade-in-up" style={{ animationDelay: '0.3s' }}>
            <IonLabel position="stacked">Transmisie</IonLabel>
            <IonSelect value={transmission} onIonChange={e => setTransmission(e.detail.value)}>
              <IonSelectOption value="Manuală">Manuală</IonSelectOption>
              <IonSelectOption value="Automată">Automată</IonSelectOption>
              <IonSelectOption value="Semi-automată">Semi-automată</IonSelectOption>
            </IonSelect>
          </IonItem>

          <IonItem className="fade-in-up" style={{ animationDelay: '0.35s' }}>
            <IonLabel position="stacked">Culoare</IonLabel>
            <IonInput value={color} onIonChange={e => setColor(e.detail.value || '')} />
          </IonItem>
        </div>

        <IonLoading isOpen={saving} className="loading-modal-animation" message="Se salvează..." />
        {savingError && (
          <div className="error-modal-animation" style={{
            padding: '15px',
            margin: '15px',
            background: '#ff6b6b',
            color: 'white',
            borderRadius: '8px',
            textAlign: 'center'
          }}>
            ❌ {savingError.message || 'Failed to save car'}
          </div>
        )}

        {/* Photo Action Sheet with Custom Animation */}
        <IonActionSheet
          isOpen={showPhotoActionSheet}
          onDidDismiss={() => setShowPhotoActionSheet(false)}
          cssClass="photo-modal-animation"
          buttons={[
            {
              text: '📸 Fă o Poză',
              icon: camera,
              handler: handleTakePhoto,
              cssClass: 'modal-button-hover'
            },
            {
              text: '🖼️ Alege din Galerie',
              icon: image,
              handler: handlePickPhoto,
              cssClass: 'modal-button-hover'
            },
            {
              text: 'Anulează',
              role: 'cancel',
              cssClass: 'modal-close-button'
            },
          ]}
        />

        {/* Map Modal */}
        <MapModal
          isOpen={showMapModal}
          onClose={() => setShowMapModal(false)}
          onLocationSelect={handleLocationSelect}
          initialLat={carLocation?.latitude || 46.7712}
          initialLng={carLocation?.longitude || 23.6236}
        />
      </IonContent>
    </IonPage>
  );
};

export default CarEdit;
