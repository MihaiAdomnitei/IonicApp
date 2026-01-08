import React, { useContext, useState } from 'react';
import { RouteComponentProps } from 'react-router';
import {
  IonContent,
  IonFab,
  IonFabButton,
  IonHeader,
  IonIcon,
  IonLoading,
  IonPage,
  IonTitle,
  IonToolbar,
  IonRefresher,
  IonRefresherContent,
  IonText,
  IonGrid,
  IonRow,
  IonCol,
  IonInfiniteScroll,
  IonInfiniteScrollContent,
  IonSearchbar,
  IonChip,
  IonLabel,
  IonBadge,
  IonButton,
} from '@ionic/react';
import { add, refresh, cloudOfflineOutline, cloudDoneOutline, funnel, logOut } from 'ionicons/icons';
import Car from './Item';
import { getLogger } from '../core';
import { ItemContext } from './ItemProvider';
import { AuthContext } from '../auth';
import { useNetwork } from '../hooks/useNetwork';
import { MapModal } from '../components';
import './ItemList.css';

const log = getLogger('CarList');

const CarList: React.FC<RouteComponentProps> = ({ history }) => {
  const { 
    items, 
    fetching, 
    fetchingError, 
    refreshItems, 
    loadMore, 
    hasMore,
    pendingOperations,
    searchText,
    setSearchText,
    filterValue,
    setFilterValue,
  } = useContext(ItemContext);
  
  const { logout } = useContext(AuthContext);
  const networkStatus = useNetwork();
  const [showFilters, setShowFilters] = useState(false);
  const [showMapModal, setShowMapModal] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState<{ lat: number; lng: number }>();

  const handleRefresh = async (event: CustomEvent) => {
    await refreshItems?.();
    event.detail.complete();
  };

  const handleInfiniteScroll = async (event: CustomEvent) => {
    await loadMore?.();
    (event.target as HTMLIonInfiniteScrollElement).complete();
  };

  const handleSearch = (value: string) => {
    setSearchText?.(value);
  };

  const handleFilterChange = (value: string) => {
    setFilterValue?.(value);
  };

  const handleLogout = () => {
    logout?.();
    history.push('/login');
  };

  const handleViewLocation = (lat: number, lng: number) => {
    setSelectedLocation({ lat, lng });
    setShowMapModal(true);
  };

  const getGarageStats = () => {
    const totalCars = items?.length || 0;
    const availableCars = items?.filter(car => !car.sold).length || 0;
    const soldCars = totalCars - availableCars;
    
    return { totalCars, availableCars, soldCars };
  };

  const stats = getGarageStats();

  log('render', { itemsCount: items?.length, networkConnected: networkStatus.connected });
  
  return (
    <IonPage>
      <IonHeader className="garage-header">
        <IonToolbar>
          <IonTitle className="garage-title">
            <div className="title-content">
              <span className="garage-icon">🏁</span>
              <span>Garajul Meu</span>
            </div>
          </IonTitle>
          <IonButton slot="end" fill="clear" onClick={handleLogout}>
            <IonIcon icon={logOut} />
          </IonButton>
        </IonToolbar>
        
        {/* Network Status Bar */}
        <IonToolbar color={networkStatus.connected ? 'success' : 'warning'}>
          <div className="network-status">
            <IonIcon icon={networkStatus.connected ? cloudDoneOutline : cloudOfflineOutline} />
            <span>
              {networkStatus.connected ? 'Online' : 'Offline'}
              {!networkStatus.connected && ' - Datele sunt salvate local'}
            </span>
          </div>
        </IonToolbar>
        
        {/* Pending Operations Alert */}
        {pendingOperations && pendingOperations.length > 0 && (
          <IonToolbar color="warning">
            <div className="pending-sync">
              <IonText>
                {pendingOperations.length} {pendingOperations.length === 1 ? 'mașină nesincronizată' : 'mașini nesincronizate'}
                {networkStatus.connected && ' - Se sincronizează...'}
              </IonText>
            </div>
          </IonToolbar>
        )}
        
        {/* Search and Filter */}
        <IonToolbar>
          <IonSearchbar
            value={searchText}
            onIonChange={e => handleSearch(e.detail.value || '')}
            placeholder="Caută mașini..."
            debounce={500}
          />
        </IonToolbar>
        
        <IonToolbar>
          <div className="filter-container">
            <IonButton 
              fill="clear" 
              size="small" 
              onClick={() => setShowFilters(!showFilters)}
            >
              <IonIcon icon={funnel} slot="start" />
              Filtre
            </IonButton>
            
            {showFilters && (
              <div className="filter-chips">
                <IonChip 
                  color={filterValue === '' ? 'primary' : 'medium'}
                  onClick={() => handleFilterChange('')}
                >
                  <IonLabel>Toate</IonLabel>
                </IonChip>
                <IonChip 
                  color={filterValue === 'available' ? 'primary' : 'medium'}
                  onClick={() => handleFilterChange('available')}
                >
                  <IonLabel>Disponibile</IonLabel>
                </IonChip>
                <IonChip 
                  color={filterValue === 'sold' ? 'primary' : 'medium'}
                  onClick={() => handleFilterChange('sold')}
                >
                  <IonLabel>Vândute</IonLabel>
                </IonChip>
                <IonChip 
                  color={filterValue === 'Benzină' ? 'primary' : 'medium'}
                  onClick={() => handleFilterChange('Benzină')}
                >
                  <IonLabel>Benzină</IonLabel>
                </IonChip>
                <IonChip 
                  color={filterValue === 'Motorină' ? 'primary' : 'medium'}
                  onClick={() => handleFilterChange('Motorină')}
                >
                  <IonLabel>Motorină</IonLabel>
                </IonChip>
                <IonChip 
                  color={filterValue === 'Hibrid' ? 'primary' : 'medium'}
                  onClick={() => handleFilterChange('Hibrid')}
                >
                  <IonLabel>Hibrid</IonLabel>
                </IonChip>
                <IonChip 
                  color={filterValue === 'Electric' ? 'primary' : 'medium'}
                  onClick={() => handleFilterChange('Electric')}
                >
                  <IonLabel>Electric</IonLabel>
                </IonChip>
              </div>
            )}
          </div>
        </IonToolbar>
      </IonHeader>
      
      <IonContent className="garage-content">
        <IonRefresher slot="fixed" onIonRefresh={handleRefresh}>
          <IonRefresherContent
            pullingIcon={refresh}
            refreshingSpinner="circles"
            pullingText="Trage pentru a actualiza..."
            refreshingText="Se actualizează garajul..."
          />
        </IonRefresher>

        <IonLoading isOpen={fetching && !items} message="Se încarcă mașinile din garaj..." />

        {/* Garage Stats */}
        {items && items.length > 0 && (
          <div className="garage-stats">
            <IonGrid>
              <IonRow>
                <IonCol size="4">
                  <div className="stat-card">
                    <div className="stat-number">{stats.totalCars}</div>
                    <div className="stat-label">Total Mașini</div>
                  </div>
                </IonCol>
                <IonCol size="4">
                  <div className="stat-card available">
                    <div className="stat-number">{stats.availableCars}</div>
                    <div className="stat-label">Disponibile</div>
                  </div>
                </IonCol>
                <IonCol size="4">
                  <div className="stat-card sold">
                    <div className="stat-number">{stats.soldCars}</div>
                    <div className="stat-label">Vândute</div>
                  </div>
                </IonCol>
              </IonRow>
            </IonGrid>
          </div>
        )}

        {/* Cars Grid */}
        {items && items.length > 0 ? (
          <>
            <div className="garage-grid">
              {items.map(({ id, brand, model, year, price, mileage, fuelType, transmission, color, sold, date, synced, photoPath, location}, index) =>
                <div key={id} className="car-wrapper stagger-item" style={{ animationDelay: `${index * 0.05}s` }}>
                  {synced === false && (
                    <IonBadge color="warning" className="sync-badge pulse-animation">
                      Nesincronizat
                    </IonBadge>
                  )}
                  <Car 
                    id={id} 
                    brand={brand} 
                    model={model} 
                    year={year} 
                    price={price} 
                    mileage={mileage} 
                    fuelType={fuelType} 
                    transmission={transmission} 
                    color={color} 
                    sold={sold} 
                    date={date}
                    photoPath={photoPath}
                    location={location}
                    onEdit={id => history.push(`/car/${id}`)}
                    onViewLocation={handleViewLocation}
                  />
                </div>
              )}
            </div>
            
            {/* Infinite Scroll */}
            <IonInfiniteScroll
              threshold="100px"
              disabled={!hasMore || !networkStatus.connected}
              onIonInfinite={handleInfiniteScroll}
            >
              <IonInfiniteScrollContent
                loadingSpinner="bubbles"
                loadingText="Se încarcă mai multe mașini..."
              />
            </IonInfiniteScroll>
            
            {!hasMore && networkStatus.connected && (
              <div className="end-message">
                <IonText color="medium">
                  <p>Ai ajuns la finalul listei</p>
                </IonText>
              </div>
            )}
          </>
        ) : !fetching && (
          <div className="empty-garage">
            <div className="empty-icon">🚗</div>
            <IonText className="empty-title">
              {searchText || filterValue ? 'Nu s-au găsit mașini' : 'Garajul este gol'}
            </IonText>
            <IonText className="empty-subtitle">
              {searchText || filterValue 
                ? 'Încearcă să modifici criteriile de căutare' 
                : 'Adaugă prima ta mașină pentru a începe'}
            </IonText>
          </div>
        )}

        {fetchingError && (
          <div className="error-message">
            <IonText color="danger">
              {fetchingError.message || 'Eroare la încărcarea mașinilor din garaj'}
            </IonText>
          </div>
        )}

        {/* Add Car Button */}
        <IonFab vertical="bottom" horizontal="end" slot="fixed" className="add-car-fab">
          <IonFabButton
            color="primary"
            onClick={() => history.push('/car')}
            className="fab-button"
          >
            <IonIcon icon={add} />
          </IonFabButton>
        </IonFab>
      </IonContent>

      {/* Map Modal for viewing location */}
      <MapModal
        isOpen={showMapModal}
        onClose={() => setShowMapModal(false)}
        initialLat={selectedLocation?.lat || 46.7712}
        initialLng={selectedLocation?.lng || 23.6236}
        readOnly={true}
      />
    </IonPage>
  );
};

export default CarList;
