import { useState, useEffect, useRef, useCallback } from 'react';

export const useWebcam = () => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const isStartingRef = useRef<boolean>(false);
  
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [isCameraActive, setIsCameraActive] = useState<boolean>(false);
  const [permissionError, setPermissionError] = useState<string | null>(null);
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>('');

  // Discover available video input devices
  const updateDevices = useCallback(async () => {
    try {
      if (!navigator.mediaDevices?.enumerateDevices) return;
      const allDevices = await navigator.mediaDevices.enumerateDevices();
      const videoDevices = allDevices.filter(device => device.kind === 'videoinput');
      setDevices(videoDevices);
      if (videoDevices.length > 0 && !selectedDeviceId) {
        setSelectedDeviceId(videoDevices[0].deviceId);
      }
    } catch (err) {
      console.error('Error listing camera devices:', err);
    }
  }, [selectedDeviceId]);

  // Keep stream and videoRef in sync whenever either changes
  useEffect(() => {
    if (videoRef.current && stream) {
      if (videoRef.current.srcObject !== stream) {
        videoRef.current.srcObject = stream;
      }
      videoRef.current.play().catch(e => {
        // Autoplay may be deferred until user interaction in some browsers
        console.warn('Video play deferred or blocked:', e);
      });
    }
  }, [stream]);

  // Start webcam stream
  const startWebcam = useCallback(async (deviceId?: string) => {
    if (isStartingRef.current) return;
    isStartingRef.current = true;

    // Stop any existing stream first
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }

    const targetDeviceId = deviceId || selectedDeviceId;
    const constraints: MediaStreamConstraints = {
      video: targetDeviceId 
        ? { deviceId: { exact: targetDeviceId }, width: { ideal: 640 }, height: { ideal: 480 } }
        : { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } }
    };

    try {
      setPermissionError(null);
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error('Camera API (getUserMedia) not supported in this browser environment.');
      }

      const mediaStream = await navigator.mediaDevices.getUserMedia(constraints);
      streamRef.current = mediaStream;
      setStream(mediaStream);
      setIsCameraActive(true);
      
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
        videoRef.current.play().catch(e => console.warn('Error initiating video play:', e));
      }
      
      // Update device list now that permissions are granted
      await updateDevices();
    } catch (err: any) {
      console.error('Error starting camera stream:', err);
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        setPermissionError('Camera permission denied. Please allow camera access in your browser settings.');
      } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        setPermissionError('No camera device detected. Please connect a webcam.');
      } else {
        setPermissionError(`Failed to access camera: ${err.message || 'Unknown error'}`);
      }
      setIsCameraActive(false);
      setStream(null);
      streamRef.current = null;
    } finally {
      isStartingRef.current = false;
    }
  }, [selectedDeviceId, updateDevices]);

  // Stop webcam stream
  const stopWebcam = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setStream(null);
    setIsCameraActive(false);
  }, []);

  // Capture canvas frame helper
  const captureFrame = useCallback((targetCanvas: HTMLCanvasElement): string | null => {
    if (!videoRef.current || !isCameraActive) return null;
    const context = targetCanvas.getContext('2d');
    if (!context) return null;

    // Match canvas dimensions to the video
    const width = videoRef.current.videoWidth || 640;
    const height = videoRef.current.videoHeight || 480;
    targetCanvas.width = width;
    targetCanvas.height = height;

    // Draw the current video frame on the canvas
    context.drawImage(videoRef.current, 0, 0, width, height);

    // Return as data URL
    return targetCanvas.toDataURL('image/jpeg');
  }, [isCameraActive]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
        streamRef.current = null;
      }
    };
  }, []);

  return {
    videoRef,
    stream,
    isCameraActive,
    permissionError,
    devices,
    selectedDeviceId,
    setSelectedDeviceId,
    startWebcam,
    stopWebcam,
    captureFrame
  };
};

export default useWebcam;
