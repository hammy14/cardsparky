/**
 * Mobile Card Scanner Component
 * Handles camera scanning for barcode/QR code and card image capture
 * Task 1317: Camera Scanning
 */

import { useState, useRef, useEffect } from 'react';
import CameraService from '../services/cameraService';
import '../styles/mobile.css';

export default function MobileCardScanner({ onCardScanned, onClose }) {
  const [isScanning, setIsScanning] = useState(false);
  const [scanMode, setScanMode] = useState('barcode'); // 'barcode' or 'image'
  const [error, setError] = useState(null);
  const [cameras, setCameras] = useState([]);
  const [selectedCamera, setSelectedCamera] = useState(null);
  const [scannedData, setScannedData] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const cameraServiceRef = useRef(null);

  // Initialize camera service
  useEffect(() => {
    cameraServiceRef.current = new CameraService();
    loadAvailableCameras();

    return () => {
      if (cameraServiceRef.current) {
        cameraServiceRef.current.stopCamera();
      }
    };
  }, []);

  // Load available cameras
  const loadAvailableCameras = async () => {
    try {
      const availableCameras = await CameraService.prototype.getAvailableCameras.call(
        cameraServiceRef.current
      );
      setCameras(availableCameras);
      if (availableCameras.length > 0) {
        setSelectedCamera(availableCameras[0].deviceId);
      }
    } catch (err) {
      console.error('Error loading cameras:', err);
      setError('Failed to load cameras');
    }
  };

  // Start camera
  const startCamera = async () => {
    try {
      setError(null);
      setIsProcessing(true);

      if (!CameraService.isCameraSupported()) {
        throw new Error('Camera not supported on this device');
      }

      const constraints = selectedCamera
        ? { video: { deviceId: { exact: selectedCamera } } }
        : { video: { facingMode: 'environment' } };

      await cameraServiceRef.current.startCamera(videoRef.current, constraints);
      setIsScanning(true);

      if (scanMode === 'barcode') {
        startBarcodeScanning();
      }
    } catch (err) {
      console.error('Error starting camera:', err);
      setError(err.message || 'Failed to start camera');
    } finally {
      setIsProcessing(false);
    }
  };

  // Start barcode scanning
  const startBarcodeScanning = async () => {
    try {
      if (!CameraService.isBarcodeDetectionSupported()) {
        setError('Barcode detection not supported on this device');
        return;
      }

      await cameraServiceRef.current.startScanning(
        (barcode) => {
          setScannedData({
            type: 'barcode',
            format: barcode.format,
            value: barcode.value,
            timestamp: new Date().toISOString()
          });
          cameraServiceRef.current.stopScanning();
          setIsScanning(false);
        },
        { stopOnDetect: true }
      );
    } catch (err) {
      console.error('Error starting barcode scan:', err);
      setError('Failed to start barcode scanning');
    }
  };

  // Capture card image
  const captureCardImage = async () => {
    try {
      setIsProcessing(true);
      setError(null);

      const imageBlob = await cameraServiceRef.current.captureImage(canvasRef.current);
      const imageUrl = cameraServiceRef.current.getImageDataUrl();

      // Detect card in image
      const detection = cameraServiceRef.current.detectCard(canvasRef.current);

      setScannedData({
        type: 'image',
        imageUrl,
        imageBlob,
        detection,
        timestamp: new Date().toISOString()
      });

      setIsScanning(false);
    } catch (err) {
      console.error('Error capturing image:', err);
      setError('Failed to capture image');
    } finally {
      setIsProcessing(false);
    }
  };

  // Stop camera
  const stopCamera = () => {
    if (cameraServiceRef.current) {
      cameraServiceRef.current.stopCamera();
    }
    setIsScanning(false);
    setScannedData(null);
  };

  // Handle scan result
  const handleScanResult = () => {
    if (scannedData && onCardScanned) {
      onCardScanned(scannedData);
    }
    stopCamera();
    onClose?.();
  };

  // Switch camera
  const switchCamera = async (deviceId) => {
    try {
      setSelectedCamera(deviceId);
      stopCamera();
      setTimeout(() => startCamera(), 500);
    } catch (err) {
      console.error('Error switching camera:', err);
      setError('Failed to switch camera');
    }
  };

  // Retry scan
  const retryScan = () => {
    setScannedData(null);
    setError(null);
    startCamera();
  };

  return (
    <div className="mobile-modal open">
      <div className="mobile-modal-content">
        <div className="mobile-modal-header">
          <h2 className="mobile-modal-title">Scan Card</h2>
          <button
            className="mobile-modal-close"
            onClick={onClose}
            aria-label="Close scanner"
          >
            ✕
          </button>
        </div>

        {/* Mode Selection */}
        {!isScanning && !scannedData && (
          <div className="mobile-form" style={{ marginBottom: '1.5rem' }}>
            <div className="mobile-form-group">
              <label className="mobile-form-label">Scan Mode</label>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button
                  className={`mobile-btn ${scanMode === 'barcode' ? 'mobile-btn-primary' : 'mobile-btn-secondary'}`}
                  onClick={() => setScanMode('barcode')}
                  style={{ flex: 1 }}
                >
                  📱 Barcode
                </button>
                <button
                  className={`mobile-btn ${scanMode === 'image' ? 'mobile-btn-primary' : 'mobile-btn-secondary'}`}
                  onClick={() => setScanMode('image')}
                  style={{ flex: 1 }}
                >
                  📷 Image
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Camera Selection */}
        {cameras.length > 1 && !isScanning && !scannedData && (
          <div className="mobile-form-group" style={{ marginBottom: '1.5rem' }}>
            <label className="mobile-form-label">Camera</label>
            <select
              className="mobile-form-input"
              value={selectedCamera || ''}
              onChange={(e) => switchCamera(e.target.value)}
            >
              {cameras.map((camera) => (
                <option key={camera.deviceId} value={camera.deviceId}>
                  {camera.label || `Camera ${cameras.indexOf(camera) + 1}`}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Error Message */}
        {error && (
          <div
            style={{
              background: 'rgba(239, 68, 68, 0.1)',
              color: '#ef4444',
              padding: '1rem',
              borderRadius: '8px',
              marginBottom: '1rem',
              fontSize: '14px'
            }}
          >
            ⚠️ {error}
          </div>
        )}

        {/* Video Stream */}
        {isScanning && (
          <div style={{ position: 'relative', marginBottom: '1.5rem' }}>
            <video
              ref={videoRef}
              style={{
                width: '100%',
                borderRadius: '12px',
                background: '#000',
                display: 'block'
              }}
              playsInline
            />
            <div className="swipe-indicator" />
            <div
              style={{
                position: 'absolute',
                top: '50%',
                left: '50%',
                transform: 'translate(-50%, -50%)',
                width: '80%',
                height: '60%',
                border: '2px solid rgba(59, 130, 246, 0.5)',
                borderRadius: '8px',
                pointerEvents: 'none'
              }}
            />
          </div>
        )}

        {/* Canvas for image capture */}
        <canvas
          ref={canvasRef}
          style={{ display: 'none' }}
        />

        {/* Scanned Result Preview */}
        {scannedData && (
          <div className="mobile-card" style={{ marginBottom: '1.5rem' }}>
            <div className="mobile-card-header">
              <h3 className="mobile-card-title">Scan Result</h3>
              <span className="mobile-badge mobile-badge-success">
                ✓ Detected
              </span>
            </div>

            {scannedData.type === 'barcode' && (
              <div className="mobile-card-content">
                <div style={{ marginBottom: '0.75rem' }}>
                  <strong>Format:</strong> {scannedData.format}
                </div>
                <div style={{ marginBottom: '0.75rem' }}>
                  <strong>Value:</strong>
                  <code
                    style={{
                      display: 'block',
                      background: 'var(--bg-tertiary, #f3f4f6)',
                      padding: '0.5rem',
                      borderRadius: '4px',
                      marginTop: '0.25rem',
                      wordBreak: 'break-all',
                      fontSize: '12px'
                    }}
                  >
                    {scannedData.value}
                  </code>
                </div>
              </div>
            )}

            {scannedData.type === 'image' && (
              <div className="mobile-card-content">
                <img
                  src={scannedData.imageUrl}
                  alt="Captured card"
                  style={{
                    width: '100%',
                    borderRadius: '8px',
                    marginBottom: '0.75rem'
                  }}
                />
                {scannedData.detection?.detected && (
                  <div style={{ color: '#10b981', fontSize: '14px' }}>
                    ✓ Card detected (Confidence: {(scannedData.detection.confidence * 100).toFixed(0)}%)
                  </div>
                )}
                {!scannedData.detection?.detected && (
                  <div style={{ color: '#f59e0b', fontSize: '14px' }}>
                    ⚠️ No card detected in image
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Action Buttons */}
        <div className="mobile-form" style={{ gap: '0.75rem' }}>
          {!isScanning && !scannedData && (
            <button
              className="mobile-btn mobile-btn-primary"
              onClick={startCamera}
              disabled={isProcessing}
              style={{ opacity: isProcessing ? 0.6 : 1 }}
            >
              {isProcessing ? '⏳ Starting...' : '📷 Start Camera'}
            </button>
          )}

          {isScanning && scanMode === 'image' && (
            <button
              className="mobile-btn mobile-btn-primary"
              onClick={captureCardImage}
              disabled={isProcessing}
              style={{ opacity: isProcessing ? 0.6 : 1 }}
            >
              {isProcessing ? '⏳ Capturing...' : '📸 Capture Image'}
            </button>
          )}

          {isScanning && (
            <button
              className="mobile-btn mobile-btn-secondary"
              onClick={stopCamera}
            >
              Cancel
            </button>
          )}

          {scannedData && (
            <>
              <button
                className="mobile-btn mobile-btn-primary"
                onClick={handleScanResult}
              >
                ✓ Use This Scan
              </button>
              <button
                className="mobile-btn mobile-btn-secondary"
                onClick={retryScan}
              >
                🔄 Scan Again
              </button>
            </>
          )}
        </div>

        {/* Info Text */}
        {!isScanning && !scannedData && (
          <div
            style={{
              marginTop: '1.5rem',
              padding: '1rem',
              background: 'var(--bg-secondary, #f3f4f6)',
              borderRadius: '8px',
              fontSize: '13px',
              color: 'var(--text-muted, #6b7280)',
              lineHeight: '1.6'
            }}
          >
            <strong>Tips:</strong>
            <ul style={{ margin: '0.5rem 0 0 1.25rem', paddingLeft: 0 }}>
              <li>Ensure good lighting for best results</li>
              <li>Hold camera steady and close to the card</li>
              <li>For barcodes: align with the scanning frame</li>
              <li>For images: capture the entire card</li>
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
