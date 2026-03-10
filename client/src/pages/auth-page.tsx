import { useState, useEffect, useMemo } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Checkbox } from "@/components/ui/checkbox";
import { Shield, ArrowLeft, Eye, EyeOff, Lock, UserPlus } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import PasswordRecovery from "@/components/password-recovery";
import { queryClient } from "@/lib/queryClient";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

// Password validation hook
const usePasswordValidation = (password: string, firstName: string, lastName: string, username: string, email: string) => {
  return useMemo(() => {
    const validations = [
      {
        id: 'length',
        text: 'Minimum 8 characters',
        valid: password.length >= 8
      },
      {
        id: 'uppercase',
        text: 'Minimum 1 uppercase letter (A-Z)',
        valid: (password.match(/[A-Z]/g) || []).length >= 1
      },
      {
        id: 'special',
        text: 'Minimum 1 special symbol (excluding \\)',
        valid: (password.match(/[^a-zA-Z0-9\\]/g) || []).length >= 1
      },
      {
        id: 'no-backslash',
        text: 'Must not contain backslash (\\)',
        valid: !password.includes('\\')
      },
      {
        id: 'no-personal-info',
        text: 'Must not contain personal information',
        valid: !password.toLowerCase().includes(firstName.toLowerCase()) &&
               !password.toLowerCase().includes(lastName.toLowerCase()) &&
               !password.toLowerCase().includes(username.toLowerCase()) &&
               !password.toLowerCase().includes(email.toLowerCase())
      }
    ];

    const isValid = validations.every(v => v.valid);
    
    return { validations, isValid };
  }, [password, firstName, lastName, username, email]);
};

export default function AuthPage() {
  const [, setLocation] = useLocation();
  const { user, isLoading, loginMutation, registerMutation } = useAuth();
  const { toast } = useToast();
  const [showPassword, setShowPassword] = useState(false);
  const [showRecovery, setShowRecovery] = useState(false);
  const [activeTab, setActiveTab] = useState("login");
  
  // Form states
  const [loginUsername, setLoginUsername] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [registerUsername, setRegisterUsername] = useState("");
  const [registerEmail, setRegisterEmail] = useState("");
  const [registerFirstName, setRegisterFirstName] = useState("");
  const [registerLastName, setRegisterLastName] = useState("");
  const [registerPassword, setRegisterPassword] = useState("");
  const [registerConfirmPassword, setRegisterConfirmPassword] = useState("");
  const [agreeToTerms, setAgreeToTerms] = useState(false);

  // Password visibility states
  const [showRegisterPassword, setShowRegisterPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Password validation states
  const [showPasswordTooltip, setShowPasswordTooltip] = useState(false);
  const [showConfirmPasswordTooltip, setShowConfirmPasswordTooltip] = useState(false);
  
  // Password validation
  const passwordValidation = usePasswordValidation(
    registerPassword,
    registerFirstName,
    registerLastName,
    registerUsername,
    registerEmail
  );

  // Redirect if already authenticated
  useEffect(() => {
    if (user && !isLoading) {
      // If user is authenticated but hasn't completed face enrollment, redirect to enrollment
      if (!user.faceEnrolled) {
        setLocation("/enroll");
      } else {
        setLocation("/");
      }
    }
  }, [user, isLoading, setLocation]);

  const onLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await loginMutation.mutateAsync({
        username: loginUsername,
        password: loginPassword
      });
      setLocation("/");
    } catch (error) {
      // Error handling is done in the mutation
    }
  };

  const onRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (registerPassword !== registerConfirmPassword) {
      toast({
        title: "Registration failed",
        description: "Passwords don't match",
        variant: "destructive",
      });
      return;
    }
    
    // Check if password meets all requirements
    if (!passwordValidation.isValid) {
      toast({
        title: "Registration failed",
        description: "Password does not meet security requirements",
        variant: "destructive",
      });
      return;
    }
    
    try {
      const userData = {
        username: registerUsername,
        email: registerEmail,
        firstName: registerFirstName,
        lastName: registerLastName,
        password: registerPassword,
      };
      
      await registerMutation.mutateAsync(userData);
      // After successful registration, redirect to enrollment page
      setLocation("/enroll");
    } catch (error) {
      // Error handling is done in the mutation
    }
  };

  if (showRecovery) {
    return <PasswordRecovery onBack={() => setShowRecovery(false)} />;
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Navigation */}
      <nav className="border-b border-border bg-card/50 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <Link href="/" data-testid="link-back">
              <Button variant="ghost" className="flex items-center space-x-2">
                <ArrowLeft className="w-4 h-4" />
                <span>Back</span>
              </Button>
            </Link>
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-gradient-to-br from-primary to-chart-2 rounded-lg flex items-center justify-center">
                <Shield className="text-primary-foreground w-4 h-4" />
              </div>
              <span className="text-xl font-bold">SecureVault</span>
            </div>
            <div className="w-16"></div>
          </div>
        </div>
      </nav>

      <div className="flex min-h-screen">
        {/* Auth Forms */}
        <div className="flex-1 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
          <div className="max-w-md w-full space-y-8">
            <div className="text-center">
              <h2 className="text-3xl font-bold">Welcome to SecureVault</h2>
              <p className="mt-2 text-muted-foreground">
                Sign in to your account or create a new one
              </p>
            </div>

            <Card className="border-border">
              <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="login" data-testid="tab-signin">Sign In</TabsTrigger>
                  <TabsTrigger value="register" data-testid="tab-signup">Sign Up</TabsTrigger>
                </TabsList>

                <TabsContent value="login">
                  <CardHeader>
                    <CardTitle>Sign In</CardTitle>
                    <CardDescription>
                      Enter your credentials to access your encrypted files
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <form onSubmit={onLogin} className="space-y-4">
                      <div>
                        <Label htmlFor="username" data-testid="label-username">Username</Label>
                        <Input
                          id="username"
                          type="text"
                          value={loginUsername}
                          onChange={(e) => setLoginUsername(e.target.value)}
                          className="mt-1"
                          placeholder="Enter your username"
                          data-testid="input-username"
                        />
                      </div>

                      <div>
                        <Label htmlFor="password" data-testid="label-password">Password</Label>
                        <div className="relative mt-1">
                          <Input
                            id="password"
                            type={showPassword ? "text" : "password"}
                            value={loginPassword}
                            onChange={(e) => setLoginPassword(e.target.value)}
                            placeholder="Enter your password"
                            data-testid="input-password"
                          />
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                            onClick={() => setShowPassword(!showPassword)}
                            data-testid="button-toggle-password"
                          >
                            {showPassword ? (
                              <EyeOff className="h-4 w-4" />
                            ) : (
                              <Eye className="h-4 w-4" />
                            )}
                          </Button>
                        </div>
                      </div>

                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-2">
                          <Checkbox id="remember" />
                          <Label htmlFor="remember" className="text-sm">
                            Remember me
                          </Label>
                        </div>
                        <Button 
                          variant="link" 
                          size="sm" 
                          type="button"
                          onClick={() => setShowRecovery(true)}
                        >
                          Forgot password?
                        </Button>
                      </div>

                      <Button
                        type="submit"
                        className="w-full"
                        disabled={loginMutation.isPending}
                        data-testid="button-signin"
                      >
                        {loginMutation.isPending ? (
                          <>
                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                            Signing in...
                          </>
                        ) : (
                          <>
                            <Lock className="mr-2 w-4 h-4" />
                            Sign In
                          </>
                        )}
                      </Button>
                    </form>
                  </CardContent>
                </TabsContent>

                <TabsContent value="register">
                  <CardHeader>
                    <CardTitle>Create Account</CardTitle>
                    <CardDescription>
                      Set up your secure account with biometric protection
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <form onSubmit={onRegister} className="space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <Label htmlFor="firstName" data-testid="label-firstname">First Name</Label>
                          <Input
                            id="firstName"
                            value={registerFirstName}
                            onChange={(e) => setRegisterFirstName(e.target.value)}
                            className="mt-1"
                            placeholder="John"
                            data-testid="input-firstname"
                          />
                        </div>
                        <div>
                          <Label htmlFor="lastName" data-testid="label-lastname">Last Name</Label>
                          <Input
                            id="lastName"
                            value={registerLastName}
                            onChange={(e) => setRegisterLastName(e.target.value)}
                            className="mt-1"
                            placeholder="Doe"
                            data-testid="input-lastname"
                          />
                        </div>
                      </div>

                      <div>
                        <Label htmlFor="username" data-testid="label-register-username">Username</Label>
                        <Input
                          id="username"
                          value={registerUsername}
                          onChange={(e) => setRegisterUsername(e.target.value)}
                          className="mt-1"
                          placeholder="Choose a username"
                          data-testid="input-register-username"
                        />
                      </div>

                      <div>
                        <Label htmlFor="email" data-testid="label-email">Email</Label>
                        <Input
                          id="email"
                          type="email"
                          value={registerEmail}
                          onChange={(e) => setRegisterEmail(e.target.value)}
                          className="mt-1"
                          placeholder="your@email.com"
                          data-testid="input-email"
                        />
                      </div>

                      <div>
                        <Label htmlFor="registerPassword" data-testid="label-register-password">Password</Label>
                        <TooltipProvider>
                          <Tooltip open={showPasswordTooltip}>
                            <TooltipTrigger asChild>
                              <div className="relative mt-1">
                                <Input
                                  id="registerPassword"
                                  type={showRegisterPassword ? "text" : "password"}
                                  value={registerPassword}
                                  onChange={(e) => setRegisterPassword(e.target.value)}
                                  onFocus={() => setShowPasswordTooltip(true)}
                                  onBlur={() => setShowPasswordTooltip(false)}
                                  placeholder="Create a strong password"
                                  data-testid="input-register-password"
                                />
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                                  onClick={() => setShowRegisterPassword(!showRegisterPassword)}
                                >
                                  {showRegisterPassword ? (
                                    <EyeOff className="h-4 w-4" />
                                  ) : (
                                    <Eye className="h-4 w-4" />
                                  )}
                                </Button>
                              </div>
                            </TooltipTrigger>
                            <TooltipContent side="right" className="p-0 border-0 bg-transparent shadow-none">
                              <div className="bg-popover border rounded-md p-3 w-64">
                                <h4 className="font-medium text-sm mb-2">Password Requirements</h4>
                                <ul className="space-y-1">
                                  {passwordValidation.validations.map((validation) => (
                                    <li key={validation.id} className="flex items-center text-xs">
                                      <div className={`w-2 h-2 rounded-full mr-2 ${validation.valid ? 'bg-green-500' : 'bg-red-500'}`}></div>
                                      <span className={validation.valid ? 'text-green-600' : 'text-red-600'}>
                                        {validation.text}
                                      </span>
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      </div>

                      <div>
                        <Label htmlFor="confirmPassword" data-testid="label-confirm-password">Confirm Password</Label>
                        <TooltipProvider>
                          <Tooltip open={showConfirmPasswordTooltip}>
                            <TooltipTrigger asChild>
                              <div className="relative mt-1">
                                <Input
                                  id="confirmPassword"
                                  type={showConfirmPassword ? "text" : "password"}
                                  value={registerConfirmPassword}
                                  onChange={(e) => setRegisterConfirmPassword(e.target.value)}
                                  onFocus={() => setShowConfirmPasswordTooltip(true)}
                                  onBlur={() => setShowConfirmPasswordTooltip(false)}
                                  placeholder="Confirm your password"
                                  data-testid="input-confirm-password"
                                />
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                >
                                  {showConfirmPassword ? (
                                    <EyeOff className="h-4 w-4" />
                                  ) : (
                                    <Eye className="h-4 w-4" />
                                  )}
                                </Button>
                              </div>
                            </TooltipTrigger>
                            <TooltipContent side="right" className="p-0 border-0 bg-transparent shadow-none">
                              <div className="bg-popover border rounded-md p-3 w-64">
                                <h4 className="font-medium text-sm mb-2">Password Confirmation</h4>
                                <ul className="space-y-1">
                                  <li className="flex items-center text-xs">
                                    <div className={`w-2 h-2 rounded-full mr-2 ${registerPassword && registerConfirmPassword && registerPassword === registerConfirmPassword ? 'bg-green-500' : 'bg-red-500'}`}></div>
                                    <span className={registerPassword && registerConfirmPassword && registerPassword === registerConfirmPassword ? 'text-green-600' : 'text-red-600'}>
                                      Passwords must match
                                    </span>
                                  </li>
                                </ul>
                              </div>
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      </div>

                      <div className="flex items-start space-x-3">
                        <Checkbox 
                          id="terms" 
                          className="mt-0.5" 
                          checked={agreeToTerms}
                          onCheckedChange={(checked) => setAgreeToTerms(checked === true)}
                        />
                        <Label htmlFor="terms" className="text-sm text-muted-foreground">
                          I agree to the Terms of Service and Privacy Policy. I understand that my biometric data
                          will be processed locally and never transmitted to servers.
                        </Label>
                      </div>

                      <Button
                        type="submit"
                        className="w-full encryption-glow"
                        disabled={registerMutation.isPending || !agreeToTerms}
                        data-testid="button-create-account"
                      >
                        {registerMutation.isPending ? (
                          <>
                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                            Creating account...
                          </>
                        ) : (
                          <>
                            <UserPlus className="mr-2 w-4 h-4" />
                            Create Account
                          </>
                        )}
                      </Button>
                    </form>
                  </CardContent>
                </TabsContent>
              </Tabs>
            </Card>
          </div>
        </div>

        {/* Hero Section */}
        <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-primary/20 to-chart-2/20 items-center justify-center p-12">
          <div className="max-w-md text-center">
            <div className="w-20 h-20 bg-gradient-to-br from-primary to-chart-2 rounded-2xl flex items-center justify-center mx-auto mb-8">
              <Shield className="text-white w-10 h-10" />
            </div>
            <h3 className="text-2xl font-bold mb-4">
              Military-Grade Security
            </h3>
            <p className="text-muted-foreground mb-8">
              Your files are encrypted with AES-256-GCM before they ever leave your device.
              Only your face can unlock them - providing unbreakable biometric security.
            </p>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div className="flex items-center space-x-2">
                <div className="w-2 h-2 bg-chart-2 rounded-full"></div>
                <span>End-to-End Encrypted</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="w-2 h-2 bg-primary rounded-full"></div>
                <span>Zero-Knowledge</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="w-2 h-2 bg-chart-3 rounded-full"></div>
                <span>Biometric Protected</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="w-2 h-2 bg-chart-4 rounded-full"></div>
                <span>Anti-Spoofing</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}