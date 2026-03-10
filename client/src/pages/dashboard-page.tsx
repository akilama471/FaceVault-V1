import { useAuth } from "@/hooks/use-auth";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { 
  Shield, 
  Lock, 
  HardDrive, 
  Eye, 
  Plus, 
  Search, 
  Grid3X3, 
  List, 
  Download,
  MoreVertical,
  FileText,
  Image,
  Video,
  FolderOpen,
  ChevronDown,
  AlertCircle,
  LogOut,
  User,
  Settings as SettingsIcon,
  ArrowRight
} from "lucide-react";
import { useState } from "react";
import FileUpload from "@/components/file-upload";
import FileManager from "@/components/file-manager";
import { EncryptedFile } from "@shared/schema";
import { Link, useLocation } from "wouter";

export default function DashboardPage() {
  const { user, logoutMutation } = useAuth();
  const [, setLocation] = useLocation();
  const [showUpload, setShowUpload] = useState(false);
  const [showEnrollmentDialog, setShowEnrollmentDialog] = useState(false);
  
  // Get user statistics
  const { data: stats } = useQuery<{totalFiles: number, totalSize: number, encryptedFiles: number}>({
    queryKey: ["/api/stats"],
  });

  // Get user files
  const { data: files = [] } = useQuery<EncryptedFile[]>({
    queryKey: ["/api/files"],
  });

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

  // Check if user has completed face enrollment
  const needsFaceEnrollment = user && (!user.publicKey || !user.faceEnrolled);

  const handleLogout = () => {
    logoutMutation.mutate();
  };

  const handleFilesClick = () => {
    if (needsFaceEnrollment) {
      setShowEnrollmentDialog(true);
    }
    // If face enrollment is complete, the Files button acts as a navigation element
    // We could add navigation logic here if needed
  };

  const handleProfileClick = () => {
    // Add profile navigation logic here
    console.log("Profile clicked");
  };

  const handleSettingsClick = () => {
    setLocation("/settings");
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Navigation */}
      <nav className="border-b border-border bg-card/90 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-6">
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 bg-gradient-to-br from-primary to-chart-2 rounded-lg flex items-center justify-center">
                  <Shield className="text-primary-foreground w-4 h-4" />
                </div>
                <span className="text-xl font-bold">SecureVault</span>
              </div>
              
              <div className="hidden md:flex items-center space-x-1">
                <Button 
                  variant="secondary" 
                  size="sm" 
                  onClick={handleFilesClick}
                >
                  <FolderOpen className="mr-2 w-4 h-4" />
                  Files
                </Button>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={() => needsFaceEnrollment ? setShowEnrollmentDialog(true) : setShowUpload(true)} 
                  data-testid="button-nav-upload"
                >
                  <Plus className="mr-2 w-4 h-4" />
                  Upload
                </Button>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={handleSettingsClick}
                >
                  <Eye className="mr-2 w-4 h-4" />
                  Settings
                </Button>
              </div>
            </div>
            
            <div className="flex items-center space-x-4">
              {/* Security Status */}
              <div className="hidden sm:flex items-center space-x-2 px-3 py-2 bg-chart-2/20 text-chart-2 rounded-lg text-sm">
                <div className="w-2 h-2 bg-chart-2 rounded-full animate-pulse"></div>
                <span>Secure Session</span>
              </div>
              
              {/* User Menu */}
              <div className="relative">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" className="flex items-center space-x-3">
                      <div className="w-8 h-8 bg-gradient-to-br from-primary to-chart-2 rounded-full flex items-center justify-center">
                        <span className="text-white text-sm font-semibold">
                          {user?.firstName?.[0]}{user?.lastName?.[0]}
                        </span>
                      </div>
                      <span className="hidden sm:block text-sm font-medium">
                        {user?.firstName} {user?.lastName}
                      </span>
                      <ChevronDown className="w-4 h-4 text-muted-foreground" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-56">                    
                    <DropdownMenuItem onClick={handleSettingsClick}>
                      <SettingsIcon className="mr-2 h-4 w-4" />
                      <span>Settings</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={handleLogout}>
                      <LogOut className="mr-2 h-4 w-4" />
                      <span>Log out</span>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Face Enrollment Alert */}
        {needsFaceEnrollment && (
          <Alert variant="destructive" className="mb-6">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
                <span>
                  <strong>Face Enrollment Required:</strong> Complete your biometric enrollment to enable file encryption.
                </span>
                <Link href="/enroll">
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="mt-2 sm:mt-0 sm:ml-4"
                  >
                    Complete Enrollment
                  </Button>
                </Link>
              </div>
            </AlertDescription>
          </Alert>
        )}

        {/* Dashboard Header */}
        <div className="mb-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-3xl font-bold mb-2">Your Encrypted Files</h1>
              <p className="text-muted-foreground">Manage and access your securely encrypted documents</p>
            </div>
            
            <Button 
              onClick={() => needsFaceEnrollment ? setShowEnrollmentDialog(true) : setShowUpload(true)}
              className="mt-4 sm:mt-0 encryption-glow"
              data-testid="button-upload-file"
            >
              <Plus className="mr-2 w-5 h-5" />
              Upload File
            </Button>
          </div>
        </div>
        
        {/* Security Overview Cards */}
        <div className="grid md:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="w-10 h-10 bg-primary/20 rounded-lg flex items-center justify-center">
                  <Lock className="text-primary w-5 h-5" />
                </div>
                <span className="text-2xl font-bold text-primary" data-testid="stat-encrypted-files">
                  {stats?.totalFiles || 0}
                </span>
              </div>
              <h3 className="font-semibold mb-1">Encrypted Files</h3>
              <p className="text-sm text-muted-foreground">Total secured documents</p>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="w-10 h-10 bg-chart-2/20 rounded-lg flex items-center justify-center">
                  <HardDrive className="text-chart-2 w-5 h-5" />
                </div>
                <span className="text-2xl font-bold text-chart-2" data-testid="stat-storage-used">
                  {stats?.totalSize ? formatFileSize(stats.totalSize) : '0 MB'}
                </span>
              </div>
              <h3 className="font-semibold mb-1">Storage Used</h3>
              <p className="text-sm text-muted-foreground">Of unlimited available</p>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="w-10 h-10 bg-chart-3/20 rounded-lg flex items-center justify-center">
                  <Eye className="text-chart-3 w-5 h-5" />
                </div>
                <span className="text-2xl font-bold text-chart-3">98%</span>
              </div>
              <h3 className="font-semibold mb-1">Face Auth Rate</h3>
              <p className="text-sm text-muted-foreground">Success rate this month</p>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="w-10 h-10 bg-chart-4/20 rounded-lg flex items-center justify-center">
                  <Shield className="text-chart-4 w-5 h-5" />
                </div>
                <span className="text-2xl font-bold text-chart-4">AES-256</span>
              </div>
              <h3 className="font-semibold mb-1">Encryption</h3>
              <p className="text-sm text-muted-foreground">Military-grade security</p>
            </CardContent>
          </Card>
        </div>
        
        {/* File Manager */}
        <FileManager files={files} />
      </div>

      {/* Upload Dialog */}
      <Dialog open={showUpload} onOpenChange={setShowUpload}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <FileUpload onClose={() => setShowUpload(false)} />
        </DialogContent>
      </Dialog>

      {/* Face Enrollment Required Dialog */}
      <Dialog open={showEnrollmentDialog} onOpenChange={setShowEnrollmentDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Face Enrollment Required</DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <p className="text-muted-foreground mb-4">
              You need to complete face enrollment before you can access files or upload documents.
            </p>
            <Alert variant="destructive" className="mb-4">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                Face enrollment is required to generate your encryption keys and ensure the security of your files.
              </AlertDescription>
            </Alert>
            <div className="flex justify-end space-x-2">
              <Button variant="outline" onClick={() => setShowEnrollmentDialog(false)}>
                Cancel
              </Button>
              <Button onClick={() => setLocation("/enroll")}>
                Complete Enrollment
                <ArrowRight className="ml-2 w-4 h-4" />
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}