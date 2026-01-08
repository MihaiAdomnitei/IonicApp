import React, { memo, useEffect, useState } from 'react';
import { IonCard, IonCardContent, IonCardHeader, IonCardTitle, IonChip, IonIcon, IonText, IonImg, IonButton } from '@ionic/react';
import { calendar, speedometer, flame, settings, colorPalette, checkmarkCircle, closeCircle, locationOutline } from 'ionicons/icons';
import { getLogger } from '../core';
import { CarProps } from './ItemProps';
import { useCamera } from '../hooks/useCamera';
import './Item.css';

const log = getLogger('Car');

interface CarPropsExt extends CarProps {
  onEdit: (id?: string) => void;
  onViewLocation?: (lat: number, lng: number) => void;
}

const Car: React.FC<CarPropsExt> = ({ id, brand, model, year, price, mileage, fuelType, transmission, color, sold, date, photoPath, location, onEdit, onViewLocation }) => {
  const [displayPhoto, setDisplayPhoto] = useState<string>();
  const { loadPhoto } = useCamera();

  useEffect(() => {
    if (photoPath) {
      loadPhoto(photoPath).then(webPath => {
        if (webPath) setDisplayPhoto(webPath);
      });
    }
  }, [photoPath]);

  const getCarIcon = () => {
    const brandIcons: { [key: string]: string } = {
      'BMW': '🏎️',
      'Audi': '🚗',
      'Mercedes': '🚙',
      'Volkswagen': '🚐',
      'Ford': '🚘',
      'Toyota': '🚗',
      'Honda': '🚙',
      'Nissan': '🚗'
    };
    return brandIcons[brand] || '🚗';
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('ro-RO').format(price);
  };

  const formatMileage = (mileage: number) => {
    return new Intl.NumberFormat('ro-RO').format(mileage);
  };

  const handleViewLocation = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (location && onViewLocation) {
      onViewLocation(location.latitude, location.longitude);
    }
  };

  return (
    <IonCard className="garage-car-card" onClick={() => onEdit(id)}>
      {displayPhoto && (
        <IonImg src={displayPhoto} style={{ maxHeight: '200px', objectFit: 'cover' }} />
      )}
      <IonCardHeader>
        <div className="car-header">
          <div className="car-icon">{getCarIcon()}</div>
          <div className="car-title">
            <IonCardTitle className="car-brand-model">{brand} {model}</IonCardTitle>
            <IonText className="car-year">{year}</IonText>
          </div>
          <div className="car-status">
            <IonChip color={sold ? "danger" : "success"} className="status-chip">
              <IonIcon icon={sold ? closeCircle : checkmarkCircle} />
              <span>{sold ? 'Vândută' : 'Disponibilă'}</span>
            </IonChip>
          </div>
        </div>
      </IonCardHeader>

      <IonCardContent>
        <div className="car-price">
          <IonText className="price-text">{formatPrice(price)} €</IonText>
        </div>

        <div className="car-details">
          <div className="detail-row">
            <IonIcon icon={speedometer} className="detail-icon" />
            <IonText className="detail-text">{formatMileage(mileage)} km</IonText>
          </div>

          <div className="detail-row">
            <IonIcon icon={flame} className="detail-icon" />
            <IonText className="detail-text">{fuelType}</IonText>
          </div>

          <div className="detail-row">
            <IonIcon icon={settings} className="detail-icon" />
            <IonText className="detail-text">{transmission}</IonText>
          </div>

          <div className="detail-row">
            <IonIcon icon={colorPalette} className="detail-icon" />
            <IonText className="detail-text">{color}</IonText>
          </div>

          <div className="detail-row">
            <IonIcon icon={calendar} className="detail-icon" />
            <IonText className="detail-text">{date.toLocaleDateString('ro-RO')}</IonText>
          </div>
        </div>

        {location && (
          <IonButton
            expand="block"
            fill="outline"
            size="small"
            onClick={handleViewLocation}
            style={{ marginTop: '10px' }}
          >
            <IonIcon icon={locationOutline} slot="start" />
            Vezi Locația
          </IonButton>
        )}
      </IonCardContent>
    </IonCard>
  );
};

export default memo(Car);
