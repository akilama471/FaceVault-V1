import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Shield, Camera, CheckCircle, AlertCircle, ArrowRight } from "lucide-react";
import { faceAPIManager, FaceDescriptor } from "@/lib/face-api";
import { cryptoManager } from "@/lib/crypto";
import { indexedDBManager } from "@/lib/storage";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface FaceEnrollmentProps {
  user: any;
  onComplete: () => void;
}

export default function FaceEnrollment({ user, onComplete }: FaceEnrollmentProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [isCapturing, setIsCapturing] = useState(false);
  const [capturedFaces, setCapturedFaces] = useState<FaceDescriptor[]>([]);
  const [currentInstruction, setCurrentInstruction] = useState(0);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [livenessCheck, setLivenessCheck] = useState(false);
  const { toast } = useToast();

  const instructions = [
    'Look straight at the camera',
    'Turn your head slightly left',
    'Turn your head slightly right',
    'Blink naturally',
    'Smile slightly'
  ];

  useEffect(() => {
    startCamera();
    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  const startCamera = async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { width: 640, height: 480 },
      });
      
      setStream(mediaStream);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
    } catch (err) {
      console.error('Error accessing camera:', err);
      setError("Unable to access camera. Please check permissions.");
    }
  };

  const captureFrame = async () => {
    if (!videoRef.current || isCapturing) return;

    setIsCapturing(true);
    setError(null);

    try {
      const face = await faceAPIManager.detectFace(videoRef.current);
      
      if (!face) {
        setError("No face detected. Please position yourself properly.");
        setIsCapturing(false);
        return;
      }

      const newFaces = [...capturedFaces, face];
      setCapturedFaces(newFaces);
      
      const newProgress = Math.round((newFaces.length / instructions.length) * 100);
      setProgress(newProgress);

      if (newFaces.length < instructions.length) {
        setCurrentInstruction(currentInstruction + 1);
        toast({
          title: "Face captured successfully",
          description: `${newFaces.length}/${instructions.length} angles captured`,
        });
      } else {
        // Perform liveness check after all frames are captured
        setLivenessCheck(true);
        const isLive = await faceAPIManager.detectLiveness(videoRef.current, (instruction) => {
          // This callback is for real-time liveness instructions
          console.log("Liveness instruction:", instruction);
        });
        
        if (isLive) {
          await completeEnrollment(newFaces);
        } else {
          setError("Liveness detection failed. Please try again with natural movements.");
          setLivenessCheck(false);
        }
      }
    } catch (err) {
      console.error('Error capturing face:', err);
      setError("Failed to capture face. Please try again.");
    } finally {
      setIsCapturing(false);
    }
  };

  const completeEnrollment = async (faces: FaceDescriptor[]) => {
    setIsProcessing(true);
    
    try {
      // Generate cryptographic keys
      const keyPair = await cryptoManager.generateKeyPair();
      const publicKeyString = await cryptoManager.exportPublicKey(keyPair.publicKey);
      
      // Use the first face descriptor to generate KEK
      const kek = await cryptoManager.generateKEKFromFaceData(faces[0].descriptor);
      
      // Wrap private key with KEK
      const { wrappedKey, iv } = await cryptoManager.wrapPrivateKey(keyPair.privateKey, kek);
      
      // Store face templates locally
      const descriptors = faces.map(f => f.descriptor);
      await indexedDBManager.storeFaceTemplate(user.id, descriptors);
      
      // Store wrapped private key locally
      await indexedDBManager.storeWrappedPrivateKey(user.id, wrappedKey, iv);
      
      // Update user record on server
      await apiRequest("POST", "/api/user/keys", {
        publicKey: publicKeyString,
        wrappedPrivateKey: wrappedKey,
        faceEnrolled: true,
      });

      toast({
        title: "Face enrollment complete",
        description: "Your biometric security has been set up successfully.",
      });
      
      onComplete();
    } catch (err) {
      console.error('Enrollment error:', err);
      setError("Failed to complete enrollment. Please try again.");
    } finally {
      setIsProcessing(false);
      setLivenessCheck(false);
    }
  };

  const resetEnrollment = () => {
    setCapturedFaces([]);
    setCurrentInstruction(0);
    setProgress(0);
    setError(null);
    setLivenessCheck(false);
  };

  return (
    <div className="min-h-screen bg-background py-12">
      <div className="max-w-2xl mx-auto px-4">
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-gradient-to-br from-primary to-chart-2 rounded-xl flex items-center justify-center mx-auto mb-4">
            <Shield className="text-white w-8 h-8" />
          </div>
          <h1 className="text-3xl font-bold mb-4">Face Enrollment</h1>
          <p className="text-muted-foreground">
            We'll capture your face from multiple angles to create a secure biometric template.
            This data never leaves your device.
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Camera className="mr-2 w-5 h-5" />
              Step {currentInstruction + 1} of {instructions.length}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Progress */}
            <div>
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm font-medium">Enrollment Progress</span>
                <span className="text-sm text-muted-foreground">
                  {capturedFaces.length}/{instructions.length} angles captured
                </span>
              </div>
              <Progress value={progress} className="h-2" />
            </div>

            {/* Video Feed */}
            <div className="relative mx-auto max-w-md">
              <div className="face-capture-frame rounded-xl">
                <div className="relative bg-card rounded-lg overflow-hidden aspect-video">
                  <video
                    ref={videoRef}
                    autoPlay
                    muted
                    playsInline
                    className="w-full h-full object-cover"
                    data-testid="video-face-capture"
                  />
                  
                  {/* Face detection overlay */}
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <div className="w-48 h-48 border-2 border-primary rounded-full opacity-50 animate-pulse"></div>
                  </div>
                </div>
              </div>
            </div>

            {/* Instructions */}
            {!isProcessing && !livenessCheck && currentInstruction < instructions.length && (
              <Alert className="bg-accent/50">
                <Camera className="w-4 h-4" />
                <AlertDescription>
                  <strong>{instructions[currentInstruction]}</strong>
                  <br />
                  Position yourself clearly in the frame and click capture when ready.
                </AlertDescription>
              </Alert>
            )}

            {/* Liveness Check Message */}
            {livenessCheck && (
              <Alert className="bg-accent/50">
                <Camera className="w-4 h-4" />
                <AlertDescription>
                  <strong>Performing liveness check...</strong>
                  <br />
                  Please follow the instructions for natural movements.
                </AlertDescription>
              </Alert>
            )}

            {/* Error Message */}
            {error && (
              <Alert variant="destructive">
                <AlertCircle className="w-4 h-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            {/* Capture Status */}
            <div className="grid grid-cols-5 gap-2">
              {instructions.map((_, index) => (
                <div
                  key={index}
                  className={`aspect-square rounded-lg flex items-center justify-center ${
                    index < capturedFaces.length
                      ? 'bg-chart-2'
                      : index === currentInstruction && !isProcessing && !livenessCheck
                      ? 'bg-primary animate-pulse'
                      : 'bg-muted'
                  }`}
                  data-testid={`capture-status-${index}`}
                >
                  {index < capturedFaces.length ? (
                    <CheckCircle className="text-white w-4 h-4" />
                  ) : index === currentInstruction && !isProcessing && !livenessCheck ? (
                    <Camera className="text-white w-4 h-4" />
                  ) : null}
                </div>
              ))}
            </div>

            {/* Action Buttons */}
            <div className="flex justify-center space-x-4">
              {!isProcessing && !livenessCheck && currentInstruction < instructions.length && (
                <>
                  <Button
                    variant="outline"
                    onClick={resetEnrollment}
                    disabled={capturedFaces.length === 0}
                    data-testid="button-reset-enrollment"
                  >
                    Reset
                  </Button>
                  <Button
                    onClick={captureFrame}
                    disabled={isCapturing}
                    className="encryption-glow"
                    data-testid="button-capture-face"
                  >
                    {isCapturing ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                        Capturing...
                      </>
                    ) : (
                      <>
                        <Camera className="mr-2 w-4 h-4" />
                        Capture Face
                      </>
                    )}
                  </Button>
                </>
              )}

              {(isProcessing || livenessCheck) && (
                <div className="text-center">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
                  <p className="text-sm text-muted-foreground">
                    {livenessCheck 
                      ? "Performing liveness detection..." 
                      : "Processing biometric data and generating encryption keys..."}
                  </p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}