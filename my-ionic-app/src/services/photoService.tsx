import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { getLogger } from '../core';
import axios from 'axios';

const log = getLogger('PhotoService');

const baseUrl = 'localhost:3000';

export interface Photo {
  filepath: string;
  webviewPath?: string;
  base64?: string;
}

/**
 * Take a photo using the device camera
 */
export const takePhoto = async (): Promise<Photo | null> => {
  try {
    const image = await Camera.getPhoto({
      quality: 90,
      allowEditing: false,
      resultType: CameraResultType.Base64,
      source: CameraSource.Camera,
    });

    if (!image.base64String) {
      log('No image data returned from camera');
      return null;
    }

    // Generate filename
    const filename = `photo_${Date.now()}.jpg`;
    const filepath = filename;

    // Create photo object
    const photo: Photo = {
      filepath: filepath,
      base64: image.base64String,
      webviewPath: `data:image/jpeg;base64,${image.base64String}`,
    };

    log('Photo taken successfully', { filepath });
    return photo;
  } catch (error) {
    log('Error taking photo', error);
    throw error;
  }
};

/**
 * Save photo to device filesystem
 */
export const savePhotoToDevice = async (photo: Photo, carId: string): Promise<string> => {
  try {
    if (!photo.base64) {
      throw new Error('No photo data to save');
    }

    // Create directory for car photos if it doesn't exist
    const directory = Directory.Data;
    const carPhotosDir = `car_photos/${carId}`;

    // Save the photo
    const savedFile = await Filesystem.writeFile({
      path: `${carPhotosDir}/${photo.filepath}`,
      data: photo.base64,
      directory: directory,
      encoding: Encoding.UTF8,
    });

    log('Photo saved to device', { path: savedFile.uri });
    return savedFile.uri;
  } catch (error) {
    log('Error saving photo to device', error);
    throw error;
  }
};

/**
 * Read photo from device filesystem
 */
export const readPhotoFromDevice = async (filepath: string): Promise<string | null> => {
  try {
    const file = await Filesystem.readFile({
      path: filepath,
      directory: Directory.Data,
      encoding: Encoding.UTF8,
    });

    return `data:image/jpeg;base64,${file.data}`;
  } catch (error) {
    log('Error reading photo from device', error);
    return null;
  }
};

/**
 * Upload photo to server
 */
export const uploadPhoto = async (photo: Photo, carId: string, token: string): Promise<string> => {
  try {
    if (!photo.base64 && !photo.webviewPath) {
      throw new Error('No photo data to upload');
    }

    // Extract base64 from webviewPath if needed
    let base64Data = photo.base64;
    if (!base64Data && photo.webviewPath) {
      // Remove data URI prefix if present
      base64Data = photo.webviewPath.replace(/^data:image\/[a-z]+;base64,/, '');
    }

    if (!base64Data) {
      throw new Error('No photo data to upload');
    }

    const formData = new FormData();
    const blob = base64ToBlob(base64Data, 'image/jpeg');
    formData.append('photo', blob, photo.filepath || `photo_${Date.now()}.jpg`);

    const response = await axios.post(
      `http://${baseUrl}/car/${carId}/photo`,
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
          'Authorization': `Bearer ${token}`,
        },
      }
    );

    log('Photo uploaded successfully', { photoPath: response.data.photoPath });
    return response.data.photoPath;
  } catch (error) {
    log('Error uploading photo', error);
    throw error;
  }
};

/**
 * Convert base64 string to Blob
 */
const base64ToBlob = (base64: string, contentType: string): Blob => {
  const byteCharacters = atob(base64);
  const byteNumbers = new Array(byteCharacters.length);
  for (let i = 0; i < byteCharacters.length; i++) {
    byteNumbers[i] = byteCharacters.charCodeAt(i);
  }
  const byteArray = new Uint8Array(byteNumbers);
  return new Blob([byteArray], { type: contentType });
};

/**
 * Get photo URL (from server or device)
 */
export const getPhotoUrl = (photoPath?: string, carId?: string): string | null => {
  if (!photoPath) {
    return null;
  }

  // If it's a webview path (data URI), return as is
  if (photoPath.startsWith('data:') || photoPath.startsWith('http')) {
    return photoPath;
  }

  // If it's a server path, return server URL
  if (photoPath.startsWith('/')) {
    return `http://${baseUrl}${photoPath}`;
  }

  // Otherwise, try to read from device
  // This will be handled by the component
  return null;
};

/**
 * Delete photo from device
 */
export const deletePhotoFromDevice = async (filepath: string): Promise<void> => {
  try {
    await Filesystem.deleteFile({
      path: filepath,
      directory: Directory.Data,
    });
    log('Photo deleted from device', { filepath });
  } catch (error) {
    log('Error deleting photo from device', error);
    // Don't throw - file might not exist
  }
};

