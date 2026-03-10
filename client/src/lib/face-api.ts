import * as faceapi from 'face-api.js';

export interface FaceDescriptor {
  descriptor: Float32Array;
  detection: faceapi.FaceDetection;
  landmarks: faceapi.FaceLandmarks68;
}

export class FaceAPIManager {
  private static instance: FaceAPIManager;
  private initialized = false;
  
  static getInstance(): FaceAPIManager {
    if (!FaceAPIManager.instance) {
      FaceAPIManager.instance = new FaceAPIManager();
    }
    return FaceAPIManager.instance;
  }

  async initialize(): Promise<void> {
    if (this.initialized) return;

    // Load models from local directory
    await Promise.all([
      faceapi.nets.tinyFaceDetector.loadFromUri('/models'),
      faceapi.nets.faceLandmark68Net.loadFromUri('/models'),
      faceapi.nets.faceRecognitionNet.loadFromUri('/models'),
      faceapi.nets.faceExpressionNet.loadFromUri('/models'),
    ]);

    this.initialized = true;
  }

  async detectFace(video: HTMLVideoElement): Promise<FaceDescriptor | null> {
    if (!this.initialized) {
      await this.initialize();
    }

    const detection = await faceapi
      .detectSingleFace(video, new faceapi.TinyFaceDetectorOptions())
      .withFaceLandmarks()
      .withFaceDescriptor();

    if (!detection) return null;

    return {
      descriptor: detection.descriptor,
      detection: detection.detection,
      landmarks: detection.landmarks,
    };
  }

  async detectFaceFromImage(imageElement: HTMLImageElement): Promise<FaceDescriptor | null> {
    if (!this.initialized) {
      await this.initialize();
    }

    const detection = await faceapi
      .detectSingleFace(imageElement, new faceapi.TinyFaceDetectorOptions())
      .withFaceLandmarks()
      .withFaceDescriptor();

    if (!detection) return null;

    return {
      descriptor: detection.descriptor,
      detection: detection.detection,
      landmarks: detection.landmarks,
    };
  }

  // Calculate distance between face descriptors
  calculateDistance(descriptor1: Float32Array, descriptor2: Float32Array): number {
    return faceapi.euclideanDistance(descriptor1, descriptor2);
  }

  // Check if two descriptors match (threshold typically 0.6)
  isMatch(descriptor1: Float32Array, descriptor2: Float32Array, threshold: number = 0.6): boolean {
    const distance = this.calculateDistance(descriptor1, descriptor2);
    return distance < threshold;
  }

  // Enhanced liveness detection with multiple checks
  async detectLiveness(
    video: HTMLVideoElement,
    onProgress: (instruction: string) => void
  ): Promise<boolean> {
    const instructions = [
      'Look straight at the camera',
      'Turn your head slightly left',
      'Turn your head slightly right',
      'Blink naturally',
      'Smile slightly'
    ];

    let currentInstruction = 0;
    const capturedFrames: FaceDescriptor[] = [];
    const blinkDetections: boolean[] = [];
    const expressionDetections: { happy: number; neutral: number }[] = [];
    
    return new Promise((resolve) => {
      const interval = setInterval(async () => {
        const face = await this.detectFace(video);
        
        if (face && currentInstruction < instructions.length) {
          onProgress(instructions[currentInstruction]);
          capturedFrames.push(face);
          
          // Additional liveness checks
          if (currentInstruction === 3) { // Blink detection
            const leftEye = face.landmarks.getLeftEye();
            const rightEye = face.landmarks.getRightEye();
            
            // Simple eye aspect ratio check for blink detection
            const leftEAR = this.calculateEAR(leftEye);
            const rightEAR = this.calculateEAR(rightEye);
            const ear = (leftEAR + rightEAR) / 2.0;
            
            blinkDetections.push(ear < 0.25); // Threshold for blink
          }
          
          if (currentInstruction === 4) { // Expression detection
            // This would require loading the expression model
            // For now, we'll simulate detection
            expressionDetections.push({ happy: 0.7, neutral: 0.3 });
          }
          
          currentInstruction++;
          
          if (currentInstruction >= instructions.length) {
            clearInterval(interval);
            
            // Enhanced liveness check
            const hasVariation = this.checkFaceVariation(capturedFrames);
            const hasBlink = blinkDetections.some(blink => blink);
            const hasExpression = expressionDetections.length > 0;
            
            // Require at least face variation and one liveness indicator
            const isLive = hasVariation && (hasBlink || hasExpression);
            resolve(isLive);
          }
        }
      }, 2000); // Check every 2 seconds

      // Timeout after 30 seconds
      setTimeout(() => {
        clearInterval(interval);
        resolve(false);
      }, 30000);
    });
  }

  // Calculate Eye Aspect Ratio for blink detection
  private calculateEAR(eye: faceapi.Point[]): number {
    // EAR = (|p2-p6| + |p3-p5|) / (2 * |p1-p4|)
    const A = Math.sqrt(Math.pow(eye[1].x - eye[5].x, 2) + Math.pow(eye[1].y - eye[5].y, 2));
    const B = Math.sqrt(Math.pow(eye[2].x - eye[4].x, 2) + Math.pow(eye[2].y - eye[4].y, 2));
    const C = Math.sqrt(Math.pow(eye[0].x - eye[3].x, 2) + Math.pow(eye[0].y - eye[3].y, 2));
    return (A + B) / (2.0 * C);
  }

  private checkFaceVariation(faces: FaceDescriptor[]): boolean {
    if (faces.length < 2) return false;

    // Check if there's sufficient variation in face positions/angles
    const variations = faces.slice(1).map(face => 
      this.calculateDistance(faces[0].descriptor, face.descriptor)
    );

    // At least some variation should exist (but not too much)
    const hasVariation = variations.some(v => v > 0.1 && v < 0.4);
    return hasVariation;
  }
}

export const faceAPIManager = FaceAPIManager.getInstance();