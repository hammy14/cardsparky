/**
 * Camera Service
 * Handles camera API integration for mobile scanning
 * Supports barcode/QR code scanning and card image capture
 */

class CameraService {
  constructor() {
    this.stream = null;
    this.videoElement = null;
    this.canvasElement = null;
    this.isScanning = false;
    this.barcodeDetector = null;
    this.initBarcodeDetector();
  }

  /**
   * Initialize Barcode Detection API
   */
  async initBarcodeDetector() {
    try {
      if ('BarcodeDetector' in window) {
        this.barcodeDetector = new BarcodeDetector({
          formats: ['qr_code', 'ean_13', 'ean_8', 'code_128', 'code_39', 'upca', 'upce']
        });
      }
    } catch (error) {
      console.warn('BarcodeDetector not available:', error);
    }
  }

  /**
   * Request camera permission and start stream
   * @param {HTMLVideoElement} videoElement - Video element to display stream
   * @param {Object} options - Camera options
   * @returns {Promise<MediaStream>}
   */
  async startCamera(videoElement, options = {}) {
    try {
      const constraints = {
        video: {
          facingMode: options.facingMode || 'environment', // 'environment' for back camera
          width: options.width || { ideal: 1280 },
          height: options.height || { ideal: 720 },
          ...options.videoConstraints
        },
        audio: false
      };

      this.stream = await navigator.mediaDevices.getUserMedia(constraints);
      this.videoElement = videoElement;
      this.videoElement.srcObject = this.stream;

      // Wait for video to be ready
      return new Promise((resolve) => {
        this.videoElement.onloadedmetadata = () => {
          this.videoElement.play();
          resolve(this.stream);
        };
      });
    } catch (error) {
      console.error('Error accessing camera:', error);
      throw new Error(`Camera access failed: ${error.message}`);
    }
  }

  /**
   * Stop camera stream
   */
  stopCamera() {
    if (this.stream) {
      this.stream.getTracks().forEach(track => track.stop());
      this.stream = null;
    }
    this.isScanning = false;
  }

  /**
   * Capture image from video stream
   * @param {HTMLCanvasElement} canvasElement - Canvas to draw image to
   * @returns {Promise<Blob>}
   */
  async captureImage(canvasElement) {
    try {
      if (!this.videoElement) {
        throw new Error('Video element not initialized');
      }

      this.canvasElement = canvasElement;
      const context = this.canvasElement.getContext('2d');

      // Set canvas dimensions to match video
      this.canvasElement.width = this.videoElement.videoWidth;
      this.canvasElement.height = this.videoElement.videoHeight;

      // Draw video frame to canvas
      context.drawImage(this.videoElement, 0, 0);

      // Convert canvas to blob
      return new Promise((resolve, reject) => {
        this.canvasElement.toBlob(
          blob => resolve(blob),
          'image/jpeg',
          0.9
        );
      });
    } catch (error) {
      console.error('Error capturing image:', error);
      throw error;
    }
  }

  /**
   * Get canvas image as data URL
   * @returns {string} Data URL of captured image
   */
  getImageDataUrl() {
    if (!this.canvasElement) {
      throw new Error('No image captured');
    }
    return this.canvasElement.toDataURL('image/jpeg', 0.9);
  }

  /**
   * Scan for barcodes/QR codes in video stream
   * @param {Function} onDetect - Callback when barcode is detected
   * @param {Object} options - Scan options
   */
  async startScanning(onDetect, options = {}) {
    if (!this.barcodeDetector) {
      throw new Error('BarcodeDetector not available');
    }

    if (!this.videoElement) {
      throw new Error('Video element not initialized');
    }

    this.isScanning = true;
    const scanInterval = options.scanInterval || 500; // ms between scans

    const scan = async () => {
      if (!this.isScanning) return;

      try {
        const barcodes = await this.barcodeDetector.detect(this.videoElement);
        
        if (barcodes.length > 0) {
          barcodes.forEach(barcode => {
            onDetect({
              format: barcode.format,
              value: barcode.rawValue,
              boundingBox: barcode.boundingBox
            });
          });

          // Stop scanning after first detection if specified
          if (options.stopOnDetect) {
            this.stopScanning();
          }
        }
      } catch (error) {
        console.error('Error scanning barcode:', error);
      }

      // Continue scanning
      if (this.isScanning) {
        setTimeout(scan, scanInterval);
      }
    };

    scan();
  }

  /**
   * Stop barcode scanning
   */
  stopScanning() {
    this.isScanning = false;
  }

  /**
   * Get list of available cameras
   * @returns {Promise<Array>} Array of camera devices
   */
  async getAvailableCameras() {
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      return devices.filter(device => device.kind === 'videoinput');
    } catch (error) {
      console.error('Error enumerating devices:', error);
      return [];
    }
  }

  /**
   * Switch to different camera
   * @param {string} deviceId - Device ID of camera to switch to
   */
  async switchCamera(deviceId) {
    try {
      this.stopCamera();
      
      const constraints = {
        video: {
          deviceId: { exact: deviceId },
          facingMode: 'environment'
        },
        audio: false
      };

      this.stream = await navigator.mediaDevices.getUserMedia(constraints);
      if (this.videoElement) {
        this.videoElement.srcObject = this.stream;
      }
    } catch (error) {
      console.error('Error switching camera:', error);
      throw error;
    }
  }

  /**
   * Check if camera is supported
   * @returns {boolean}
   */
  static isCameraSupported() {
    return !!(
      navigator.mediaDevices &&
      navigator.mediaDevices.getUserMedia
    );
  }

  /**
   * Check if barcode detection is supported
   * @returns {boolean}
   */
  static isBarcodeDetectionSupported() {
    return 'BarcodeDetector' in window;
  }

  /**
   * Get camera permissions status
   * @returns {Promise<string>} 'granted', 'denied', or 'prompt'
   */
  static async getCameraPermissionStatus() {
    try {
      const result = await navigator.permissions.query({ name: 'camera' });
      return result.state;
    } catch (error) {
      console.warn('Permission query not supported:', error);
      return 'unknown';
    }
  }

  /**
   * Request camera permission
   * @returns {Promise<boolean>}
   */
  static async requestCameraPermission() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      stream.getTracks().forEach(track => track.stop());
      return true;
    } catch (error) {
      console.error('Camera permission denied:', error);
      return false;
    }
  }

  /**
   * Detect card in image using computer vision
   * Analyzes image for card-like shapes and edges
   * @param {HTMLCanvasElement} canvasElement - Canvas with image
   * @returns {Object} Detection results
   */
  detectCard(canvasElement) {
    try {
      const context = canvasElement.getContext('2d');
      const imageData = context.getImageData(0, 0, canvasElement.width, canvasElement.height);
      const data = imageData.data;

      // Simple edge detection using Sobel operator
      const edges = this.sobelEdgeDetection(imageData);
      
      // Find card boundaries
      const cardBounds = this.findCardBoundaries(edges, canvasElement.width, canvasElement.height);

      return {
        detected: cardBounds !== null,
        bounds: cardBounds,
        confidence: cardBounds ? this.calculateConfidence(edges, cardBounds) : 0
      };
    } catch (error) {
      console.error('Error detecting card:', error);
      return { detected: false, bounds: null, confidence: 0 };
    }
  }

  /**
   * Sobel edge detection
   * @private
   */
  sobelEdgeDetection(imageData) {
    const width = imageData.width;
    const height = imageData.height;
    const data = imageData.data;
    const edges = new Uint8ClampedArray(width * height);

    const sobelX = [-1, 0, 1, -2, 0, 2, -1, 0, 1];
    const sobelY = [-1, -2, -1, 0, 0, 0, 1, 2, 1];

    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        let gx = 0, gy = 0;

        for (let ky = -1; ky <= 1; ky++) {
          for (let kx = -1; kx <= 1; kx++) {
            const idx = ((y + ky) * width + (x + kx)) * 4;
            const gray = (data[idx] + data[idx + 1] + data[idx + 2]) / 3;
            const kernelIdx = (ky + 1) * 3 + (kx + 1);
            gx += gray * sobelX[kernelIdx];
            gy += gray * sobelY[kernelIdx];
          }
        }

        const magnitude = Math.sqrt(gx * gx + gy * gy);
        edges[y * width + x] = Math.min(255, magnitude);
      }
    }

    return edges;
  }

  /**
   * Find card boundaries in edge-detected image
   * @private
   */
  findCardBoundaries(edges, width, height) {
    // Find contours and approximate card rectangle
    // This is a simplified version - production would use more sophisticated algorithms
    
    let minX = width, maxX = 0, minY = height, maxY = 0;
    let edgeCount = 0;

    for (let i = 0; i < edges.length; i++) {
      if (edges[i] > 50) { // Edge threshold
        const x = i % width;
        const y = Math.floor(i / width);
        minX = Math.min(minX, x);
        maxX = Math.max(maxX, x);
        minY = Math.min(minY, y);
        maxY = Math.max(maxY, y);
        edgeCount++;
      }
    }

    if (edgeCount < 100) return null; // Not enough edges detected

    const cardWidth = maxX - minX;
    const cardHeight = maxY - minY;
    const aspectRatio = cardWidth / cardHeight;

    // Card aspect ratio is typically 0.6-0.7 (standard card is 3.5" x 2.5")
    if (aspectRatio < 0.5 || aspectRatio > 0.8) return null;

    return {
      x: minX,
      y: minY,
      width: cardWidth,
      height: cardHeight
    };
  }

  /**
   * Calculate confidence score for card detection
   * @private
   */
  calculateConfidence(edges, bounds) {
    let edgeCount = 0;
    const startIdx = bounds.y * 1280 + bounds.x; // Assuming 1280 width

    for (let i = 0; i < edges.length; i++) {
      if (edges[i] > 50) edgeCount++;
    }

    return Math.min(1, edgeCount / 1000);
  }

  /**
   * Get camera stream constraints for different quality levels
   * @param {string} quality - 'low', 'medium', 'high'
   * @returns {Object} Constraints object
   */
  static getQualityConstraints(quality = 'medium') {
    const constraints = {
      low: {
        width: { ideal: 640 },
        height: { ideal: 480 }
      },
      medium: {
        width: { ideal: 1280 },
        height: { ideal: 720 }
      },
      high: {
        width: { ideal: 1920 },
        height: { ideal: 1080 }
      }
    };

    return constraints[quality] || constraints.medium;
  }
}

export default CameraService;
