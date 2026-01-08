import { getLogger } from '../core';
import { CarProps } from '../todo/ItemProps';

const log = getLogger('storage');

const STORAGE_KEYS = {
  CARS: 'cars',
  PENDING_OPERATIONS: 'pendingOperations',
  TOKEN: 'token',
  USER: 'user',
};

export interface PendingOperation {
  id: string;
  type: 'create' | 'update' | 'delete';
  car: CarProps;
  timestamp: number;
}

// Save cars to local storage
export const saveCarsToStorage = (cars: CarProps[]) => {
  try {
    localStorage.setItem(STORAGE_KEYS.CARS, JSON.stringify(cars));
    log('Cars saved to storage:', cars.length);
  } catch (error) {
    log('Error saving cars to storage:', error);
  }
};

// Load cars from local storage
export const loadCarsFromStorage = (): CarProps[] => {
  try {
    const data = localStorage.getItem(STORAGE_KEYS.CARS);
    if (data) {
      const cars = JSON.parse(data);
      // Convert date strings back to Date objects
      return cars.map((car: any) => ({
        ...car,
        date: new Date(car.date),
      }));
    }
  } catch (error) {
    log('Error loading cars from storage:', error);
  }
  return [];
};

// Save pending operations to local storage
export const savePendingOperations = (operations: PendingOperation[]) => {
  try {
    localStorage.setItem(STORAGE_KEYS.PENDING_OPERATIONS, JSON.stringify(operations));
    log('Pending operations saved:', operations.length);
  } catch (error) {
    log('Error saving pending operations:', error);
  }
};

// Load pending operations from local storage
export const loadPendingOperations = (): PendingOperation[] => {
  try {
    const data = localStorage.getItem(STORAGE_KEYS.PENDING_OPERATIONS);
    if (data) {
      const operations = JSON.parse(data);
      return operations.map((op: any) => ({
        ...op,
        car: {
          ...op.car,
          date: new Date(op.car.date),
        },
      }));
    }
  } catch (error) {
    log('Error loading pending operations:', error);
  }
  return [];
};

// Add a pending operation
export const addPendingOperation = (operation: PendingOperation) => {
  const operations = loadPendingOperations();
  operations.push(operation);
  savePendingOperations(operations);
  log('Added pending operation:', operation);
};

// Remove a pending operation
export const removePendingOperation = (operationId: string) => {
  const operations = loadPendingOperations();
  const filtered = operations.filter(op => op.id !== operationId);
  savePendingOperations(filtered);
  log('Removed pending operation:', operationId);
};

// Clear all pending operations
export const clearPendingOperations = () => {
  savePendingOperations([]);
  log('Cleared all pending operations');
};

// Get auth token from storage
export const getAuthToken = (): string | null => {
  return localStorage.getItem(STORAGE_KEYS.TOKEN);
};

// Clear all storage
export const clearAllStorage = () => {
  localStorage.removeItem(STORAGE_KEYS.CARS);
  localStorage.removeItem(STORAGE_KEYS.PENDING_OPERATIONS);
  log('Cleared all storage');
};



