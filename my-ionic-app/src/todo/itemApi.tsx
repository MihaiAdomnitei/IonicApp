import axios from 'axios';
import { getLogger } from '../core';
import { CarProps } from './ItemProps';

const log = getLogger('carApi');

const baseUrl = 'localhost:3000';
const carUrl = `http://${baseUrl}/car`;

interface ResponseProps<T> {
  data: T;
}

function withLogs<T>(promise: Promise<ResponseProps<T>>, fnName: string): Promise<T> {
  log(`${fnName} - started`);
  return promise
    .then(res => {
      log(`${fnName} - succeeded`, res.data);
      return Promise.resolve(res.data);
    })
    .catch(err => {
      log(`${fnName} - failed`, err);
      return Promise.reject(err);
    });
}

const getConfig = () => {
  const token = localStorage.getItem('token');
  return {
    headers: {
      'Content-Type': 'application/json',
      'Authorization': token ? `Bearer ${token}` : '',
    }
  };
};

export interface PaginatedResponse {
  items: CarProps[];
  page: number;
  size: number;
  total: number;
  hasMore: boolean;
}

export const getCars: (page?: number, size?: number, search?: string, filter?: string) => Promise<PaginatedResponse> = 
  (page = 0, size = 10, search = '', filter = '') => {
    const params = new URLSearchParams();
    params.append('page', page.toString());
    params.append('size', size.toString());
    if (search) params.append('search', search);
    if (filter) params.append('filter', filter);

    return withLogs(
      axios.get(`${carUrl}?${params.toString()}`, getConfig()), 
      'getCars'
    ).then(response => {
      // Convert date strings to Date objects
      response.items = response.items.map((car: CarProps) => ({
        ...car,
        date: new Date(car.date)
      }));
      return response;
    });
  };

export const createCar: (car: CarProps) => Promise<CarProps> = car => {
  return withLogs(axios.post(carUrl, car, getConfig()), 'createCar').then(savedCar => ({
    ...savedCar,
    date: new Date(savedCar.date)
  }));
}

export const updateCar: (car: CarProps) => Promise<CarProps> = car => {
  return withLogs(axios.put(`${carUrl}/${car.id}`, car, getConfig()), 'updateCar').then(savedCar => ({
    ...savedCar,
    date: new Date(savedCar.date)
  }));
}

export const deleteCar: (id: string) => Promise<void> = id => {
  return withLogs(axios.delete(`${carUrl}/${id}`, getConfig()), 'deleteCar');
}

interface MessageData {
  event: string;
  payload: {
    car: CarProps;
  };
}

export const newWebSocket = (onMessage: (data: MessageData) => void) => {
  try {
    const ws = new WebSocket(`ws://${baseUrl}`)
    
    ws.onopen = () => {
      log('web socket onopen');
      // Authenticate WebSocket connection
      const token = localStorage.getItem('token');
      if (token) {
        ws.send(JSON.stringify({ type: 'auth', token }));
      }
    };
    
    ws.onclose = () => {
      log('web socket onclose');
    };
    
    ws.onerror = error => {
      log('web socket onerror', error);
    };
    
    ws.onmessage = messageEvent => {
      log('web socket onmessage', messageEvent.data);
      try {
        const message = JSON.parse(messageEvent.data);
        
        // Handle auth response
        if (message.type === 'auth') {
          log('WebSocket auth response:', message.status);
          return;
        }
        
        // Convert date strings to Date objects in WebSocket messages
        if (message.payload && message.payload.car) {
          message.payload.car.date = new Date(message.payload.car.date);
        }
        onMessage(message);
      } catch (parseError) {
        log('web socket parse error', parseError);
      }
    };
    
    return () => {
      ws.close();
    }
  } catch (error) {
    log('web socket creation error', error);
    return () => {};
  }
}
