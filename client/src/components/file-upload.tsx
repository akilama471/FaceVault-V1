import { useState, useCallback } from "react";
import { useDropzone } from "react-dropzone";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  Upload, 
  File, 
  Shield, 
  Lock, 
  Eye, 
  CheckCircle, 
  Loader2, 
  AlertCircle,
  X
} from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { cryptoManager } from "@/lib/crypto";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Link } from "wouter";

interface FileUploadProps {
  onClose: () => void;
}

export default function FileUpload({ onClose }: FileUploadProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [description, setDescription] = useState("");
  const [autoDelete, setAutoDelete] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadSteps, setUploadSteps] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  const onDrop = useCallback((acceptedFiles: File[]) => {
    if (acceptedFiles.length > 0) {
      const file = acceptedFiles[0];
      if (file.size > 100 * 1024 * 1024) { // 100MB limit
        setError("File size must be less than 100MB");
        return;
      }
      setSelectedFile(file);
      setError(null);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    maxFiles: 1,
    multiple: false,
  });

  const updateProgress = (step: string, progress: number) => {
    setUploadSteps(prev => [...prev, step]);
    setUploadProgress(progress);
  };

  const uploadFile = async () => {
    if (!selectedFile) {
      setError("No file selected. Please select a file to upload.");
      return;
    }
    
    if (!user) {
      setError("User not authenticated. Please log in and try again.");
      return;
    }
    
    if (!user.publicKey || !user.faceEnrolled) {
      setError("Encryption keys not available. Please complete face enrollment to generate encryption keys.");
      return;
    }

    setIsUploading(true);
    setError(null);
    setUploadSteps([]);
    setUploadProgress(0);

    try {
      updateProgress("Validating file...", 10);
      
      // Read file as ArrayBuffer
      const fileData = await selectedFile.arrayBuffer();
      
      updateProgress("Generating encryption key...", 25);
      
      // Generate AES key for file encryption
      const aesKey = await cryptoManager.generateAESKey();
      
      updateProgress("Encrypting file...", 50);
      
      // Encrypt file data
      const { encrypted, iv } = await cryptoManager.encryptFile(fileData, aesKey);
      
      updateProgress("Protecting encryption key...", 75);
      
      // Import user's public key
      const publicKey = await cryptoManager.importPublicKey(user.publicKey);
      
      // Encrypt AES key with user's public key
      const encryptedAESKey = await cryptoManager.encryptAESKey(aesKey, publicKey);
      
      updateProgress("Uploading to secure storage...", 90);
      
      // Create encrypted file blob (without IV)
      const encryptedBlob = new Blob([encrypted], { type: selectedFile.type || 'application/octet-stream' });
      
      // Convert IV to base64 for storage
      const ivBase64 = btoa(String.fromCharCode.apply(null, Array.from(iv)));
      
      // Prepare form data - preserve original file extension for proper type detection
      const formData = new FormData();
      formData.append('file', encryptedBlob, selectedFile.name);
      formData.append('originalName', selectedFile.name);
      formData.append('description', description);
      formData.append('encryptedAESKey', encryptedAESKey);
      formData.append('fileIv', ivBase64);
      formData.append('autoDelete', autoDelete ? 'true' : 'false');
      
      // Log the form data for debugging
      console.log('Sending form data:', {
        originalName: selectedFile.name,
        description: description,
        autoDelete: autoDelete ? 'true' : 'false',
        encryptedAESKey: encryptedAESKey ? 'present' : 'missing',
        fileIv: ivBase64 ? 'present' : 'missing'
      });

      // Upload encrypted file
      const response = await fetch('/api/files/upload', {
        method: 'POST',
        body: formData,
        credentials: 'include',
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Upload failed');
      }

      updateProgress("Upload complete!", 100);
      
      // Invalidate files query to refresh the list
      queryClient.invalidateQueries({ queryKey: ["/api/files"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
      
      toast({
        title: "File uploaded successfully",
        description: `${selectedFile.name} has been encrypted and stored securely.`,
      });
      
      setTimeout(onClose, 1500);
    } catch (err: any) {
      setError(err.message || "Upload failed. Please try again.");
      setIsUploading(false);
    }
  };

  const removeFile = () => {
    setSelectedFile(null);
    setError(null);
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold">Upload & Encrypt File</h2>
          <p className="text-sm text-muted-foreground">
            Files are encrypted before leaving your device
          </p>
        </div>
        <Button variant="ghost" size="sm" onClick={onClose} data-testid="button-close-upload">
          <X className="w-4 h-4" />
        </Button>
      </div>

      {!selectedFile ? (
        <div
          {...getRootProps()}
          className={`border-2 border-dashed rounded-xl p-8 text-center transition-colors cursor-pointer ${
            isDragActive
              ? 'border-primary/50 bg-primary/5'
              : 'border-border hover:border-primary/50 hover:bg-primary/5'
          }`}
          data-testid="dropzone-upload"
        >
          <input {...getInputProps()} />
          <Upload className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-lg font-semibold mb-2">Choose file to encrypt</h3>
          <p className="text-muted-foreground mb-4">
            Drag and drop a file here, or click to browse
          </p>
          <Button>Select File</Button>
          <p className="text-xs text-muted-foreground mt-4">
            Maximum file size: 100MB • Supported formats: All file types
          </p>
        </div>
      ) : (
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-primary/20 rounded-lg flex items-center justify-center">
                <File className="w-5 h-5 text-primary" />
              </div>
              <div className="flex-1">
                <h3 className="font-medium">{selectedFile.name}</h3>
                <p className="text-sm text-muted-foreground">
                  {formatFileSize(selectedFile.size)} • {selectedFile.type || 'Unknown type'}
                </p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={removeFile}
                disabled={isUploading}
                data-testid="button-remove-file"
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* File Metadata */}
      {selectedFile && !isUploading && (
        <div className="space-y-4">
          <div>
            <Label htmlFor="description">Description (Optional)</Label>
            <Textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Add a description for this file..."
              className="mt-1"
              data-testid="textarea-description"
            />
          </div>
          
          <div className="flex items-center space-x-2">
            <Checkbox
              id="autoDelete"
              checked={autoDelete}
              onCheckedChange={(checked) => setAutoDelete(checked === true)}
            />
            <Label htmlFor="autoDelete" className="text-sm">
              Auto-delete after 30 days of inactivity
            </Label>
          </div>
        </div>
      )}

      {/* Encryption Settings */}
      <Card className="bg-accent/30 border-border">
        <CardHeader>
          <CardTitle className="text-sm flex items-center">
            <Lock className="mr-2 w-4 h-4 text-primary" />
            Encryption Settings
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <div className="font-medium text-sm">Algorithm</div>
              <div className="text-xs text-muted-foreground">Encryption method</div>
            </div>
            <span className="px-2 py-1 bg-chart-2/20 text-chart-2 text-xs rounded-full font-medium">
              AES-256 GCM
            </span>
          </div>
          
          <div className="flex items-center justify-between">
            <div>
              <div className="font-medium text-sm">Key Protection</div>
              <div className="text-xs text-muted-foreground">Authentication method</div>
            </div>
            <span className="px-2 py-1 bg-primary/20 text-primary text-xs rounded-full font-medium">
              <Eye className="mr-1 w-3 h-3 inline" />
              Face ID
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Upload Progress */}
      {isUploading && (
        <Card className="bg-accent/50">
          <CardContent className="p-4">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Encrypting and uploading...</span>
                <span className="text-sm text-muted-foreground">{uploadProgress}%</span>
              </div>
              <Progress value={uploadProgress} className="h-2" />
              
              <div className="space-y-1 text-sm">
                {uploadSteps.map((step, index) => (
                  <div key={index} className="flex items-center text-muted-foreground">
                    <CheckCircle className="w-4 h-4 text-chart-2 mr-2" />
                    {step}
                  </div>
                ))}
                {isUploading && uploadProgress < 100 && (
                  <div className="flex items-center text-primary">
                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                    Processing...
                  </div>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Error Message */}
      {error && (
        <Alert variant="destructive">
          <AlertCircle className="w-4 h-4" />
          <AlertDescription>
            {error}
            {(!user?.publicKey || !user?.faceEnrolled) && (
              <div className="mt-2">
                <Link href="/enroll">
                  <Button variant="outline" size="sm" className="text-xs">
                    Complete Face Enrollment
                  </Button>
                </Link>
              </div>
            )}
          </AlertDescription>
        </Alert>
      )}

      {/* Action Buttons */}
      <div className="flex justify-end space-x-3">
        <Button
          variant="outline"
          onClick={onClose}
          disabled={isUploading}
        >
          Cancel
        </Button>
        <Button
          onClick={uploadFile}
          disabled={!selectedFile || isUploading}
          className="encryption-glow"
          data-testid="button-encrypt-upload"
        >
          {isUploading ? (
            <>
              <Loader2 className="mr-2 w-4 h-4 animate-spin" />
              Encrypting...
            </>
          ) : (
            <>
              <Shield className="mr-2 w-4 h-4" />
              Encrypt & Upload
            </>
          )}
        </Button>
      </div>
    </div>
  );
}