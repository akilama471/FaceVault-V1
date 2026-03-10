import { Link } from "wouter";
import { Shield, Lock, Eye, Server, ShieldCheck, UserPlus, Play, CheckCircle, Users, HardDrive } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background">
      {/* Navigation */}
      <nav className="border-b border-border bg-card/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-gradient-to-br from-primary to-chart-2 rounded-lg flex items-center justify-center">
                <Shield className="text-primary-foreground w-4 h-4" />
              </div>
              <span className="text-xl font-bold bg-gradient-to-r from-primary to-chart-2 bg-clip-text text-transparent">
                SecureVault
              </span>
            </div>
            
            <div className="hidden md:flex items-center space-x-8">
              <a href="#features" className="text-muted-foreground hover:text-foreground transition-colors">
                Features
              </a>
              <a href="#security" className="text-muted-foreground hover:text-foreground transition-colors">
                Security
              </a>
              <a href="#docs" className="text-muted-foreground hover:text-foreground transition-colors">
                Docs
              </a>
            </div>
            
            <div className="flex items-center space-x-3">
              <Link href="/auth" data-testid="link-signin">
                <Button variant="ghost" size="sm">
                  Sign In
                </Button>
              </Link>
              <Link href="/auth" data-testid="link-getstarted">
                <Button size="sm" className="encryption-glow">
                  Get Started
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <div className="relative overflow-hidden">
        <div className="security-grid absolute inset-0 opacity-20"></div>
        
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24">
          <div className="text-center">
            <div className="mb-8">
              <div className="inline-flex items-center px-4 py-2 rounded-full bg-primary/10 text-primary text-sm font-medium mb-6">
                <Lock className="mr-2 w-4 h-4" />
                End-to-End Encrypted File Storage
              </div>
            </div>
            
            <h1 className="text-4xl md:text-6xl font-bold mb-6">
              Your Files, Your Face,<br/>
              <span className="bg-gradient-to-r from-primary to-chart-2 bg-clip-text text-transparent">
                Your Security
              </span>
            </h1>
            
            <p className="text-xl text-muted-foreground mb-8 max-w-3xl mx-auto">
              Revolutionary biometric file encryption that keeps your data secure with military-grade cryptography. 
              Only your face can unlock your files - not even we can access them.
            </p>
            
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-12">
              <Link href="/auth" data-testid="button-start-encrypting">
                <Button size="lg" className="encryption-glow">
                  <UserPlus className="mr-2 w-5 h-5" />
                  Start Encrypting Now
                </Button>
              </Link>
              <Button variant="outline" size="lg">
                <Play className="mr-2 w-5 h-5" />
                Watch Demo
              </Button>
            </div>
            
            {/* Security Badges */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6 max-w-4xl mx-auto">
              <div className="text-center">
                <div className="w-12 h-12 bg-chart-2/20 rounded-lg flex items-center justify-center mx-auto mb-3">
                  <Lock className="text-chart-2 w-6 h-6" />
                </div>
                <h3 className="font-semibold mb-1">AES-256 GCM</h3>
                <p className="text-sm text-muted-foreground">Military-grade encryption</p>
              </div>
              <div className="text-center">
                <div className="w-12 h-12 bg-primary/20 rounded-lg flex items-center justify-center mx-auto mb-3">
                  <Eye className="text-primary w-6 h-6" />
                </div>
                <h3 className="font-semibold mb-1">Face ID</h3>
                <p className="text-sm text-muted-foreground">Biometric authentication</p>
              </div>
              <div className="text-center">
                <div className="w-12 h-12 bg-chart-3/20 rounded-lg flex items-center justify-center mx-auto mb-3">
                  <Server className="text-chart-3 w-6 h-6" />
                </div>
                <h3 className="font-semibold mb-1">Zero-Knowledge</h3>
                <p className="text-sm text-muted-foreground">Server-side security</p>
              </div>
              <div className="text-center">
                <div className="w-12 h-12 bg-chart-4/20 rounded-lg flex items-center justify-center mx-auto mb-3">
                  <ShieldCheck className="text-chart-4 w-6 h-6" />
                </div>
                <h3 className="font-semibold mb-1">Anti-Spoofing</h3>
                <p className="text-sm text-muted-foreground">Liveness detection</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Features Section */}
      <div className="py-24 bg-card/30" id="features">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold mb-4">How SecureVault Works</h2>
            <p className="text-xl text-muted-foreground max-w-3xl mx-auto">
              Three simple steps to secure your most sensitive files with biometric encryption
            </p>
          </div>
          
          <div className="grid md:grid-cols-3 gap-8">
            <div className="text-center">
              <div className="w-16 h-16 bg-gradient-to-br from-primary to-chart-2 rounded-xl flex items-center justify-center mx-auto mb-6">
                <UserPlus className="text-primary-foreground w-8 h-8" />
              </div>
              <h3 className="text-xl font-semibold mb-4">1. Enroll Your Face</h3>
              <p className="text-muted-foreground">
                Secure registration with multiple angle face capture. Your biometric data never leaves your device.
              </p>
            </div>
            <div className="text-center">
              <div className="w-16 h-16 bg-gradient-to-br from-chart-2 to-chart-3 rounded-xl flex items-center justify-center mx-auto mb-6">
                <HardDrive className="text-white w-8 h-8" />
              </div>
              <h3 className="text-xl font-semibold mb-4">2. Upload & Encrypt</h3>
              <p className="text-muted-foreground">
                Files are encrypted client-side before upload. Each file gets a unique AES-256 key protected by your biometric signature.
              </p>
            </div>
            <div className="text-center">
              <div className="w-16 h-16 bg-gradient-to-br from-chart-3 to-chart-4 rounded-xl flex items-center justify-center mx-auto mb-6">
                <CheckCircle className="text-white w-8 h-8" />
              </div>
              <h3 className="text-xl font-semibold mb-4">3. Authenticate & Access</h3>
              <p className="text-muted-foreground">
                Use face authentication to decrypt and download your files. Only you can access your data.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
