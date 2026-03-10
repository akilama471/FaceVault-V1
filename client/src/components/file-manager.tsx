import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { 
  Search, 
  Grid3X3, 
  List, 
  Download,
  MoreVertical,
  FileText,
  Image,
  Video,
  FolderOpen,
  Lock,
  Trash2,
  Eye
} from "lucide-react";
import { EncryptedFile } from "@shared/schema";
import FaceAuth from "./face-auth";
import { useAuth } from "@/hooks/use-auth";
import { cryptoManager } from "@/lib/crypto";
import { indexedDBManager } from "@/lib/storage";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface FileManagerProps {
  files: EncryptedFile[];
}

export default function FileManager({ files }: FileManagerProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState("");
  const [filterType, setFilterType] = useState("all");
  const [selectedFile, setSelectedFile] = useState<EncryptedFile | null>(null);
  const [showFaceAuth, setShowFaceAuth] = useState(false);

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const getFileIcon = (mimeType: string) => {
    if (mimeType.startsWith('image/')) return <Image className="w-5 h-5 text-purple-500" />;
    if (mimeType.startsWith('video/')) return <Video className="w-5 h-5 text-blue-500" />;
    return <FileText className="w-5 h-5 text-blue-500" />;
  };

  const formatDate = (date: string | Date) => {
    const dateObj = typeof date === 'string' ? new Date(date) : date;
    return dateObj.toLocaleDateString();
  };

  const filteredFiles = files.filter(file => {
    const matchesSearch = file.originalName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         file.description?.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesFilter = filterType === "all" || 
                         (filterType === "documents" && !file.mimeType.startsWith('image/') && !file.mimeType.startsWith('video/')) ||
                         (filterType === "images" && file.mimeType.startsWith('image/')) ||
                         (filterType === "videos" && file.mimeType.startsWith('video/'));
    
    return matchesSearch && matchesFilter;
  });

  const handleDownload = (file: EncryptedFile) => {
    setSelectedFile(file);
    setShowFaceAuth(true);
  };

  const handleFaceAuthSuccess = async () => {
    if (!selectedFile || !user) return;

    try {
      setShowFaceAuth(false);
      
      // Get stored face template to generate KEK
      const faceTemplates = await indexedDBManager.getFaceTemplate(user.id);
      if (!faceTemplates || faceTemplates.length === 0) {
        throw new Error("Face template not found");
      }

      // Generate KEK from face data
      const kek = await cryptoManager.generateKEKFromFaceData(faceTemplates[0]);

      // Get wrapped private key
      const keyData = await indexedDBManager.getWrappedPrivateKey(user.id);
      if (!keyData) {
        throw new Error("Private key not found");
      }

      // Unwrap private key
      const privateKey = await cryptoManager.unwrapPrivateKey(keyData.wrappedKey, kek, keyData.iv);

      // Decrypt AES key
      const aesKey = await cryptoManager.decryptAESKey(selectedFile.encryptedAESKey, privateKey);

      // Download encrypted file
      const response = await fetch(`/api/files/${selectedFile.id}/download`, {
        credentials: 'include',
      });

      if (!response.ok) {
        throw new Error('Failed to download file');
      }

      const encryptedData = await response.arrayBuffer();
      
      // Get IV from file metadata and convert from base64
      const ivBase64 = selectedFile.fileIv;
      const iv = new Uint8Array(atob(ivBase64).split('').map(c => c.charCodeAt(0)));

      // Decrypt file (encrypted data is just the ciphertext, no IV prefix)
      const decryptedData = await cryptoManager.decryptFile(encryptedData, aesKey, iv);

      // Create download link
      const blob = new Blob([decryptedData], { type: selectedFile.mimeType });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = selectedFile.originalName;
      a.click();
      URL.revokeObjectURL(url);

      toast({
        title: "File decrypted successfully",
        description: `${selectedFile.originalName} has been decrypted and downloaded.`,
      });

    } catch (error: any) {
      toast({
        title: "Decryption failed",
        description: error.message || "Failed to decrypt file",
        variant: "destructive",
      });
    } finally {
      setSelectedFile(null);
    }
  };

  const handleDelete = async (file: EncryptedFile) => {
    try {
      await apiRequest("DELETE", `/api/files/${file.id}`);
      queryClient.invalidateQueries({ queryKey: ["/api/files"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
      
      toast({
        title: "File deleted",
        description: `${file.originalName} has been permanently deleted.`,
      });
    } catch (error: any) {
      toast({
        title: "Delete failed",
        description: error.message || "Failed to delete file",
        variant: "destructive",
      });
    }
  };

  return (
    <>
      <Card className="border-border">
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
            <CardTitle>File Manager</CardTitle>
            
            <div className="flex items-center space-x-3 mt-4 sm:mt-0">
              <div className="relative">
                <Input
                  placeholder="Search files..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 w-64"
                  data-testid="input-search-files"
                />
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
              </div>
              
              <Select value={filterType} onValueChange={setFilterType}>
                <SelectTrigger className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Files</SelectItem>
                  <SelectItem value="documents">Documents</SelectItem>
                  <SelectItem value="images">Images</SelectItem>
                  <SelectItem value="videos">Videos</SelectItem>
                </SelectContent>
              </Select>
              
              <Button variant="ghost" size="sm">
                <Grid3X3 className="w-4 h-4" />
              </Button>
              <Button variant="ghost" size="sm">
                <List className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </CardHeader>
        
        <CardContent>
          {filteredFiles.length === 0 ? (
            <div className="text-center py-12">
              <div className="w-16 h-16 bg-muted/50 rounded-full flex items-center justify-center mx-auto mb-4">
                <FolderOpen className="w-8 h-8 text-muted-foreground" />
              </div>
              <h3 className="text-lg font-semibold mb-2">
                {files.length === 0 ? "No files yet" : "No files match your search"}
              </h3>
              <p className="text-muted-foreground mb-4">
                {files.length === 0 
                  ? "Upload your first file to get started with secure encryption"
                  : "Try adjusting your search query or filters"
                }
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredFiles.map((file) => (
                <div
                  key={file.id}
                  className="flex items-center justify-between p-4 rounded-lg border border-border hover:bg-accent/50 transition-colors group"
                  data-testid={`file-item-${file.id}`}
                >
                  <div className="flex items-center space-x-4">
                    <div className="w-10 h-10 bg-primary/20 rounded-lg flex items-center justify-center">
                      {getFileIcon(file.mimeType)}
                    </div>
                    <div>
                      <h3 className="font-medium">{file.originalName}</h3>
                      <p className="text-sm text-muted-foreground">
                        {formatFileSize(file.size)} • Encrypted {formatDate(file.createdAt || new Date().toISOString())}
                      </p>
                      {file.description && (
                        <p className="text-sm text-muted-foreground mt-1">{file.description}</p>
                      )}
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <Badge variant="secondary" className="bg-chart-2/20 text-chart-2">
                      <Lock className="mr-1 w-3 h-3" />
                      Encrypted
                    </Badge>
                    <Button
                      size="sm"
                      onClick={() => handleDownload(file)}
                      className="opacity-0 group-hover:opacity-100 transition-opacity"
                      data-testid={`button-download-${file.id}`}
                    >
                      <Download className="mr-1 w-4 h-4" />
                      Access
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDelete(file)}
                      className="opacity-0 group-hover:opacity-100 transition-opacity"
                      data-testid={`button-delete-${file.id}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Face Authentication Dialog */}
      <Dialog open={showFaceAuth} onOpenChange={setShowFaceAuth}>
        <DialogContent className="max-w-md">
          {selectedFile && user && (
            <FaceAuth
              userId={user.id}
              onSuccess={handleFaceAuthSuccess}
              onCancel={() => {
                setShowFaceAuth(false);
                setSelectedFile(null);
              }}
              title={`Access ${selectedFile.originalName}`}
              description="Face authentication required to decrypt this file"
            />
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
