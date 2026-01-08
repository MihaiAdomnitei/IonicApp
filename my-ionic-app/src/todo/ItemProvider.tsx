import React, { useCallback, useEffect, useReducer, useContext, useState } from 'react';
import PropTypes from 'prop-types';
import { getLogger } from '../core';
import { CarProps } from './ItemProps';
import { createCar, getCars, newWebSocket, updateCar, PaginatedResponse } from './itemApi';
import { 
  saveCarsToStorage, 
  loadCarsFromStorage, 
  addPendingOperation, 
  loadPendingOperations, 
  removePendingOperation,
  PendingOperation 
} from '../utils/storage';
import { useNetwork } from '../hooks/useNetwork';
import { AuthContext } from '../auth';

const log = getLogger('CarProvider');

type SaveCarFn = (car: CarProps) => Promise<any>;

export interface CarsState {
  items?: CarProps[],
  fetching: boolean,
  fetchingError?: Error | null,
  saving: boolean,
  savingError?: Error | null,
  saveItem?: SaveCarFn,
  refreshItems?: () => Promise<void>,
  loadMore?: () => Promise<void>,
  hasMore?: boolean,
  page?: number,
  pendingOperations?: PendingOperation[],
  searchText?: string,
  setSearchText?: (text: string) => void,
  filterValue?: string,
  setFilterValue?: (value: string) => void,
}

interface ActionProps {
  type: string,
  payload?: any,
}

const initialState: CarsState = {
  fetching: false,
  saving: false,
  hasMore: true,
  page: 0,
  pendingOperations: [],
  searchText: '',
  filterValue: '',
};

const FETCH_CARS_STARTED = 'FETCH_CARS_STARTED';
const FETCH_CARS_SUCCEEDED = 'FETCH_CARS_SUCCEEDED';
const FETCH_CARS_FAILED = 'FETCH_CARS_FAILED';
const SAVE_CAR_STARTED = 'SAVE_CAR_STARTED';
const SAVE_CAR_SUCCEEDED = 'SAVE_CAR_SUCCEEDED';
const SAVE_CAR_FAILED = 'SAVE_CAR_FAILED';
const LOAD_MORE_STARTED = 'LOAD_MORE_STARTED';
const LOAD_MORE_SUCCEEDED = 'LOAD_MORE_SUCCEEDED';
const LOAD_MORE_FAILED = 'LOAD_MORE_FAILED';
const UPDATE_PENDING_OPERATIONS = 'UPDATE_PENDING_OPERATIONS';

const reducer: (state: CarsState, action: ActionProps) => CarsState =
  (state, { type, payload }) => {
    log(`reducer action: ${type}`, payload);
    switch(type) {
      case FETCH_CARS_STARTED:
        return { ...state, fetching: true, fetchingError: null };
      case FETCH_CARS_SUCCEEDED:
        log('FETCH_CARS_SUCCEEDED', payload.items);
        return { 
          ...state, 
          items: payload.items, 
          fetching: false, 
          hasMore: payload.hasMore,
          page: payload.page 
        };
      case FETCH_CARS_FAILED:
        log('FETCH_CARS_FAILED', payload.error);
        return { ...state, fetchingError: payload.error, fetching: false };
      case SAVE_CAR_STARTED:
        return { ...state, savingError: null, saving: true };
      case SAVE_CAR_SUCCEEDED:
        const items = [...(state.items || [])];
        const item = payload.item;
        const index = items.findIndex(it => it.id === item.id);
        if (index === -1) {
          items.splice(0, 0, item);
        } else {
          items[index] = item;
        }
        return { ...state,  items, saving: false };
      case SAVE_CAR_FAILED:
        return { ...state, savingError: payload.error, saving: false };
      case LOAD_MORE_STARTED:
        return { ...state, fetching: true };
      case LOAD_MORE_SUCCEEDED:
        const existingItems = state.items || [];
        const newItems = payload.items;
        // Avoid duplicates
        const mergedItems = [...existingItems];
        newItems.forEach((newItem: CarProps) => {
          if (!mergedItems.find(item => item.id === newItem.id)) {
            mergedItems.push(newItem);
          }
        });
        return { 
          ...state, 
          items: mergedItems, 
          fetching: false,
          hasMore: payload.hasMore,
          page: payload.page
        };
      case LOAD_MORE_FAILED:
        return { ...state, fetching: false };
      case UPDATE_PENDING_OPERATIONS:
        return { ...state, pendingOperations: payload.operations };
      default:
        return state;
    }
  };

export const ItemContext = React.createContext<CarsState>(initialState);

interface CarProviderProps {
  children: PropTypes.ReactNodeLike,
}

export const ItemProvider: React.FC<CarProviderProps> = ({ children }) => {
  const [state, dispatch] = useReducer(reducer, initialState);
  const { items, fetching, fetchingError, saving, savingError, hasMore, page, pendingOperations } = state;
  const { isAuthenticated } = useContext(AuthContext);
  const networkStatus = useNetwork();
  const [searchText, setSearchText] = useState('');
  const [filterValue, setFilterValue] = useState('');

  useEffect(getCarsEffect, [isAuthenticated, searchText, filterValue]);
  useEffect(wsEffect, [isAuthenticated]);
  useEffect(syncEffect, [networkStatus.connected, isAuthenticated]);
  
  const saveItem = useCallback<SaveCarFn>(saveCarCallback, [networkStatus.connected]);
  
  const refreshItems = useCallback(async () => {
    if (!isAuthenticated) return;
    
    try {
      log('refreshItems started');
      dispatch({ type: FETCH_CARS_STARTED });
      
      if (networkStatus.connected) {
        const response = await getCars(0, 10, searchText, filterValue);
        saveCarsToStorage(response.items);
        dispatch({ 
          type: FETCH_CARS_SUCCEEDED, 
          payload: { items: response.items, hasMore: response.hasMore, page: 0 } 
        });
      } else {
        const cachedItems = loadCarsFromStorage();
        dispatch({ 
          type: FETCH_CARS_SUCCEEDED, 
          payload: { items: cachedItems, hasMore: false, page: 0 } 
        });
      }
    } catch (error) {
      log('refreshItems failed, loading from cache');
      const cachedItems = loadCarsFromStorage();
      if (cachedItems.length > 0) {
        dispatch({ 
          type: FETCH_CARS_SUCCEEDED, 
          payload: { items: cachedItems, hasMore: false, page: 0 } 
        });
      } else {
        dispatch({ type: FETCH_CARS_FAILED, payload: { error } });
      }
    }
  }, [isAuthenticated, networkStatus.connected, searchText, filterValue]);

  const loadMore = useCallback(async () => {
    if (!isAuthenticated || !networkStatus.connected || !hasMore || fetching) return;
    
    try {
      log('loadMore started', page);
      dispatch({ type: LOAD_MORE_STARTED });
      const nextPage = (page || 0) + 1;
      const response = await getCars(nextPage, 10, searchText, filterValue);
      dispatch({ 
        type: LOAD_MORE_SUCCEEDED, 
        payload: { items: response.items, hasMore: response.hasMore, page: nextPage } 
      });
    } catch (error) {
      log('loadMore failed', error);
      dispatch({ type: LOAD_MORE_FAILED });
    }
  }, [isAuthenticated, networkStatus.connected, hasMore, page, fetching, searchText, filterValue]);

  const value = { 
    items, 
    fetching, 
    fetchingError, 
    saving, 
    savingError, 
    saveItem, 
    refreshItems,
    loadMore,
    hasMore,
    page,
    pendingOperations,
    searchText,
    setSearchText,
    filterValue,
    setFilterValue,
  };
  
  log('returns', { items: items?.length, fetching, fetchingError: fetchingError?.message });
  
  return (
    <ItemContext.Provider value={value}>
      {children}
    </ItemContext.Provider>
  );

  function getCarsEffect() {
    if (!isAuthenticated) {
      return;
    }

    let canceled = false;
    fetchCars();
    return () => {
      canceled = true;
    }

    async function fetchCars() {
      try {
        log('fetchCars started');
        dispatch({ type: FETCH_CARS_STARTED });
        
        if (networkStatus.connected) {
          const response = await getCars(0, 10, searchText, filterValue);
          log('fetchCars succeeded');
          if (!canceled) {
            saveCarsToStorage(response.items);
            dispatch({ 
              type: FETCH_CARS_SUCCEEDED, 
              payload: { items: response.items, hasMore: response.hasMore, page: 0 } 
            });
          }
        } else {
          log('Offline mode - loading from cache');
          const cachedItems = loadCarsFromStorage();
          if (!canceled) {
            dispatch({ 
              type: FETCH_CARS_SUCCEEDED, 
              payload: { items: cachedItems, hasMore: false, page: 0 } 
            });
          }
        }
      } catch (error) {
        log('fetchCars failed, loading from cache');
        if (!canceled) {
          const cachedItems = loadCarsFromStorage();
          if (cachedItems.length > 0) {
            dispatch({ 
              type: FETCH_CARS_SUCCEEDED, 
              payload: { items: cachedItems, hasMore: false, page: 0 } 
            });
          } else {
            dispatch({ type: FETCH_CARS_FAILED, payload: { error } });
          }
        }
      }
    }
  }

  async function saveCarCallback(car: CarProps) {
    try {
      log('saveCar started');
      dispatch({ type: SAVE_CAR_STARTED });
      
      if (networkStatus.connected) {
        // Try to save online
        try {
          const savedCar = await (car.id && car.id.length < 20 ? updateCar(car) : createCar(car));
          log('saveCar succeeded online');
          dispatch({ type: SAVE_CAR_SUCCEEDED, payload: { item: savedCar } });
          
          // Update local storage
          const currentItems = items || [];
          const index = currentItems.findIndex(it => it.id === savedCar.id);
          if (index === -1) {
            saveCarsToStorage([savedCar, ...currentItems]);
          } else {
            currentItems[index] = savedCar;
            saveCarsToStorage(currentItems);
          }
        } catch (error) {
          log('saveCar failed online, saving offline');
          await saveOffline(car);
        }
      } else {
        log('Offline mode - saving locally');
        await saveOffline(car);
      }
    } catch (error) {
      log('saveCar failed');
      dispatch({ type: SAVE_CAR_FAILED, payload: { error } });
    }
  }

  async function saveOffline(car: CarProps) {
    // Generate temporary ID if creating new car
    if (!car.id || car.id.length > 20) {
      car.id = `temp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }
    
    car.date = car.date || new Date();
    
    // Mark as not synced
    const offlineCar = { ...car, synced: false };
    
    // Add to pending operations
    const operation: PendingOperation = {
      id: `op_${Date.now()}`,
      type: car.id.startsWith('temp_') ? 'create' : 'update',
      car: offlineCar,
      timestamp: Date.now(),
    };
    addPendingOperation(operation);
    
    // Update local state
    dispatch({ type: SAVE_CAR_SUCCEEDED, payload: { item: offlineCar } });
    
    // Update local storage
    const currentItems = items || [];
    const index = currentItems.findIndex(it => it.id === offlineCar.id);
    if (index === -1) {
      saveCarsToStorage([offlineCar, ...currentItems]);
    } else {
      currentItems[index] = offlineCar;
      saveCarsToStorage(currentItems);
    }
    
    // Update pending operations in state
    dispatch({ 
      type: UPDATE_PENDING_OPERATIONS, 
      payload: { operations: loadPendingOperations() } 
    });
  }

  function wsEffect() {
    if (!isAuthenticated) {
      return;
    }

    let canceled = false;
    log('wsEffect - connecting');
    
    const timeoutId = setTimeout(() => {
      if (!canceled) {
        const closeWebSocket = newWebSocket(message => {
          if (canceled) {
            return;
          }
          try {
            const { event, payload: { car }} = message;
            log(`ws message, car ${event}`);
            if (event === 'created' || event === 'updated') {
              dispatch({ type: SAVE_CAR_SUCCEEDED, payload: { item: car } });
            }
          } catch (error) {
            log('ws message processing error', error);
          }
        });
        
        (wsEffect as any).closeWebSocket = closeWebSocket;
      }
    }, 1000);
    
    return () => {
      log('wsEffect - disconnecting');
      canceled = true;
      clearTimeout(timeoutId);
      if ((wsEffect as any).closeWebSocket) {
        (wsEffect as any).closeWebSocket();
      }
    }
  }

  function syncEffect() {
    if (!isAuthenticated || !networkStatus.connected) {
      return;
    }

    let canceled = false;
    syncPendingOperations();

    return () => {
      canceled = true;
    }

    async function syncPendingOperations() {
      const operations = loadPendingOperations();
      
      if (operations.length === 0) {
        return;
      }

      log('Syncing pending operations:', operations.length);

      for (const operation of operations) {
        if (canceled) break;

        try {
          let savedCar;
          
          if (operation.type === 'create') {
            // Remove temp ID before creating
            const carToCreate = { ...operation.car };
            delete carToCreate.id;
            savedCar = await createCar(carToCreate);
          } else {
            savedCar = await updateCar(operation.car);
          }

          log('Synced operation:', operation.id);
          
          // Update local state with synced car
          if (!canceled) {
            dispatch({ type: SAVE_CAR_SUCCEEDED, payload: { item: savedCar } });
            
            // Update local storage
            const currentItems = items || [];
            const index = currentItems.findIndex(it => 
              it.id === operation.car.id || it.id === savedCar.id
            );
            
            if (index !== -1) {
              currentItems[index] = savedCar;
            } else {
              currentItems.unshift(savedCar);
            }
            saveCarsToStorage(currentItems);
          }
          
          // Remove from pending operations
          removePendingOperation(operation.id);
        } catch (error) {
          log('Failed to sync operation:', operation.id, error);
          // Keep the operation for next sync attempt
        }
      }

      if (!canceled) {
        // Update pending operations in state
        dispatch({ 
          type: UPDATE_PENDING_OPERATIONS, 
          payload: { operations: loadPendingOperations() } 
        });
      }
    }
  }
};
