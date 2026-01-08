import { Camera, CameraResultType, CameraSource, Photo } from '@capacitor/camera';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Capacitor } from '@capacitor/core';
import { useState } from 'react';
import { getLogger } from '../core';

const log = getLogger('useCamera');

export interface PhotoResult {
  filepath: string;
  webviewPath: string;
}

export function useCamera() {
  const [photo, setPhoto] = useState<PhotoResult>();
  const isNativePlatform = Capacitor.isNativePlatform();

  const takePhoto = async (): Promise<PhotoResult | undefined> => {
    try {
      // For web, use native camera with live preview
      if (!isNativePlatform) {
        return await takePhotoWithWebcam();
      }

      const photo = await Camera.getPhoto({
        resultType: CameraResultType.Uri,
        source: CameraSource.Camera,
        quality: 90,
        allowEditing: true,
        saveToGallery: true,
      });

      const savedPhoto = await savePicture(photo);
      setPhoto(savedPhoto);
      return savedPhoto;
    } catch (error) {
      log('Error taking photo:', error);
      return undefined;
    }
  };

  // NEW: Web camera with live video preview
  const takePhotoWithWebcam = (): Promise<PhotoResult> => {
    return new Promise((resolve, reject) => {
      // Create modal overlay
      const modal = document.createElement('div');
      modal.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0, 0, 0, 0.95);
        z-index: 99999;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        animation: fadeIn 0.3s ease-out;
      `;

      // Create video element for live preview
      const video = document.createElement('video');
      video.autoplay = true;
      video.style.cssText = `
        max-width: 90%;
        max-height: 70vh;
        border-radius: 12px;
        box-shadow: 0 10px 40px rgba(0, 0, 0, 0.5);
        animation: scaleIn 0.4s ease-out;
      `;

      // Create canvas for capturing photo
      const canvas = document.createElement('canvas');
      canvas.style.display = 'none';

      // Create controls container
      const controls = document.createElement('div');
      controls.style.cssText = `
        display: flex;
        gap: 20px;
        margin-top: 30px;
        animation: slideInUp 0.5s ease-out;
      `;

      // Capture button
      const captureBtn = document.createElement('button');
      captureBtn.innerHTML = '📸 Fă Poza';
      captureBtn.style.cssText = `
        padding: 15px 40px;
        font-size: 18px;
        font-weight: bold;
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        color: white;
        border: none;
        border-radius: 50px;
        cursor: pointer;
        box-shadow: 0 8px 20px rgba(102, 126, 234, 0.4);
        transition: all 0.3s ease;
      `;
      captureBtn.onmouseover = () => {
        captureBtn.style.transform = 'translateY(-3px) scale(1.05)';
        captureBtn.style.boxShadow = '0 12px 30px rgba(102, 126, 234, 0.6)';
      };
      captureBtn.onmouseout = () => {
        captureBtn.style.transform = 'translateY(0) scale(1)';
        captureBtn.style.boxShadow = '0 8px 20px rgba(102, 126, 234, 0.4)';
      };

      // Cancel button
      const cancelBtn = document.createElement('button');
      cancelBtn.innerHTML = '❌ Anulează';
      cancelBtn.style.cssText = `
        padding: 15px 40px;
        font-size: 18px;
        font-weight: bold;
        background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
        color: white;
        border: none;
        border-radius: 50px;
        cursor: pointer;
        box-shadow: 0 8px 20px rgba(245, 87, 108, 0.4);
        transition: all 0.3s ease;
      `;
      cancelBtn.onmouseover = () => {
        cancelBtn.style.transform = 'translateY(-3px) scale(1.05)';
        cancelBtn.style.boxShadow = '0 12px 30px rgba(245, 87, 108, 0.6)';
      };
      cancelBtn.onmouseout = () => {
        cancelBtn.style.transform = 'translateY(0) scale(1)';
        cancelBtn.style.boxShadow = '0 8px 20px rgba(245, 87, 108, 0.4)';
      };

      // Add status text
      const statusText = document.createElement('div');
      statusText.innerHTML = '📷 Camera ta este activă';
      statusText.style.cssText = `
        color: white;
        font-size: 16px;
        margin-bottom: 20px;
        animation: pulse 2s ease-in-out infinite;
      `;

      controls.appendChild(captureBtn);
      controls.appendChild(cancelBtn);

      modal.appendChild(statusText);
      modal.appendChild(video);
      modal.appendChild(canvas);
      modal.appendChild(controls);
      document.body.appendChild(modal);

      // Initialize camera stream
      let stream: MediaStream;

      navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 1280 },
          height: { ideal: 720 },
          facingMode: 'user'
        }
      })
        .then((mediaStream) => {
          stream = mediaStream;
          video.srcObject = stream;
          statusText.innerHTML = '✅ Camera este gata! Apasă butonul pentru a face poza';
          statusText.style.color = '#4ade80';
        })
        .catch((error) => {
          log('Error accessing camera:', error);
          statusText.innerHTML = '❌ Nu pot accesa camera. Verifică permisiunile browserului.';
          statusText.style.color = '#ef4444';

          setTimeout(() => {
            cleanup();
            reject(new Error('Camera access denied'));
          }, 3000);
        });

      // Capture photo
      captureBtn.onclick = () => {
        // Set canvas dimensions to match video
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;

        // Draw video frame to canvas
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

          // Convert canvas to blob
          canvas.toBlob((blob) => {
            if (blob) {
              const reader = new FileReader();
              reader.onload = (event: any) => {
                const result: PhotoResult = {
                  filepath: `webcam_${Date.now()}.jpg`,
                  webviewPath: event.target.result,
                };

                setPhoto(result);
                cleanup();

                // Success animation
                const successOverlay = document.createElement('div');
                successOverlay.style.cssText = `
                  position: fixed;
                  top: 0;
                  left: 0;
                  width: 100%;
                  height: 100%;
                  background: rgba(74, 222, 128, 0.3);
                  z-index: 100000;
                  pointer-events: none;
                  animation: flashSuccess 0.5s ease-out;
                `;
                document.body.appendChild(successOverlay);
                setTimeout(() => successOverlay.remove(), 500);

                resolve(result);
              };
              reader.onerror = () => {
                cleanup();
                reject(new Error('Failed to read photo'));
              };
              reader.readAsDataURL(blob);
            }
          }, 'image/jpeg', 0.9);
        }
      };

      // Cancel
      cancelBtn.onclick = () => {
        cleanup();
        reject(new Error('User cancelled'));
      };

      // Cleanup function
      const cleanup = () => {
        if (stream) {
          stream.getTracks().forEach(track => track.stop());
        }
        modal.remove();
      };

      // Add CSS animations
      const style = document.createElement('style');
      style.textContent = `
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes scaleIn {
          from { transform: scale(0.8); opacity: 0; }
          to { transform: scale(1); opacity: 1; }
        }
        @keyframes slideInUp {
          from { transform: translateY(30px); opacity: 0; }
          to { transform: translateY(0); opacity: 1; }
        }
        @keyframes flashSuccess {
          0% { opacity: 0; }
          50% { opacity: 1; }
          100% { opacity: 0; }
        }
      `;
      document.head.appendChild(style);
    });
  };

  const pickPhoto = async (): Promise<PhotoResult | undefined> => {
    try {
      // For web, use file input fallback
      if (!isNativePlatform) {
        return await pickPhotoWeb();
      }

      const photo = await Camera.getPhoto({
        resultType: CameraResultType.Uri,
        source: CameraSource.Photos,
        quality: 90,
        allowEditing: true,
      });

      const savedPhoto = await savePicture(photo);
      setPhoto(savedPhoto);
      return savedPhoto;
    } catch (error) {
      log('Error picking photo:', error);
      return undefined;
    }
  };

  // Web fallback for picking photo
  const pickPhotoWeb = (): Promise<PhotoResult> => {
    return new Promise((resolve, reject) => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'image/*';

      input.onchange = async (e: any) => {
        const file = e.target.files[0];
        if (file) {
          const reader = new FileReader();
          reader.onload = (event: any) => {
            const result: PhotoResult = {
              filepath: file.name,
              webviewPath: event.target.result,
            };
            setPhoto(result);
            resolve(result);
          };
          reader.onerror = reject;
          reader.readAsDataURL(file);
        } else {
          reject(new Error('No file selected'));
        }
      };

      input.click();
    });
  };

  const savePicture = async (photo: Photo): Promise<PhotoResult> => {
    const fileName = new Date().getTime() + '.jpeg';

    try {
      // For web, skip filesystem storage
      if (!isNativePlatform) {
        return {
          filepath: fileName,
          webviewPath: photo.webPath!,
        };
      }

      // Read the photo as base64
      const response = await fetch(photo.webPath!);
      const blob = await response.blob();
      const base64Data = await convertBlobToBase64(blob) as string;

      // Save to filesystem
      const savedFile = await Filesystem.writeFile({
        path: fileName,
        data: base64Data,
        directory: Directory.Data,
      });

      log('Photo saved:', savedFile.uri);

      return {
        filepath: fileName,
        webviewPath: photo.webPath!,
      };
    } catch (error) {
      log('Error saving photo:', error);
      throw error;
    }
  };

  const loadPhoto = async (filepath: string): Promise<string | undefined> => {
    try {
      // For web, return the filepath as-is (it's already a data URL)
      if (!isNativePlatform) {
        return filepath;
      }

      const file = await Filesystem.readFile({
        path: filepath,
        directory: Directory.Data,
      });
      return `data:image/jpeg;base64,${file.data}`;
    } catch (error) {
      log('Error loading photo:', error);
      return undefined;
    }
  };

  const deletePhoto = async (filepath: string): Promise<void> => {
    try {
      // For web, nothing to delete from filesystem
      if (!isNativePlatform) {
        log('Photo deleted (web mode):', filepath);
        return;
      }

      await Filesystem.deleteFile({
        path: filepath,
        directory: Directory.Data,
      });
      log('Photo deleted:', filepath);
    } catch (error) {
      log('Error deleting photo:', error);
    }
  };

  const convertBlobToBase64 = (blob: Blob): Promise<string | ArrayBuffer | null> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = reject;
      reader.onload = () => {
        resolve(reader.result);
      };
      reader.readAsDataURL(blob);
    });
  };

  return {
    photo,
    takePhoto,
    pickPhoto,
    loadPhoto,
    deletePhoto,
  };
}
