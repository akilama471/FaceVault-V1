import { useState } from "react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { ArrowLeft, Mail, Lock, CheckCircle } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface PasswordRecoveryProps {
  onBack: () => void;
}

export default function PasswordRecovery({ onBack }: PasswordRecoveryProps) {
  const { toast } = useToast();
  const [step, setStep] = useState<"request" | "verify">("request");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validateEmail = (email: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const validateOtp = (otp: string): boolean => {
    return otp.length === 6 && /^\d+$/.test(otp);
  };

  const validatePassword = (password: string): boolean => {
    return password.length >= 8;
  };

  const validateConfirmPassword = (password: string, confirmPassword: string): boolean => {
    return password === confirmPassword;
  };

  const onRequestOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    const newErrors: Record<string, string> = {};
    
    if (!validateEmail(email)) {
      newErrors.email = "Invalid email address";
    }
    
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }
    
    setIsLoading(true);
    try {
      await apiRequest("POST", "/api/recovery/request", { email });
      setStep("verify");
      toast({
        title: "OTP Sent",
        description: "Check your email for the recovery code",
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to send recovery code",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const onVerifyOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    const newErrors: Record<string, string> = {};
    
    if (!validateEmail(email)) {
      newErrors.email = "Invalid email address";
    }
    
    if (!validateOtp(otp)) {
      newErrors.otp = "OTP must be 6 digits";
    }
    
    if (!validatePassword(newPassword)) {
      newErrors.newPassword = "Password must be at least 8 characters";
    }
    
    if (!validateConfirmPassword(newPassword, confirmPassword)) {
      newErrors.confirmPassword = "Passwords don't match";
    }
    
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }
    
    setIsLoading(true);
    try {
      await apiRequest("POST", "/api/recovery/verify", { email, otp, newPassword });
      setSuccess(true);
      toast({
        title: "Password Reset Successful",
        description: "You can now sign in with your new password",
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to reset password",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  if (success) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-md w-full space-y-8">
          <Card>
            <CardHeader>
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <CheckCircle className="w-8 h-8 text-green-600" />
              </div>
              <CardTitle className="text-center">Password Reset Complete</CardTitle>
              <CardDescription className="text-center">
                Your password has been successfully reset
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button className="w-full" onClick={onBack}>
                Return to Sign In
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Navigation */}
      <nav className="border-b border-border bg-card/50 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <Button variant="ghost" className="flex items-center space-x-2" onClick={onBack}>
              <ArrowLeft className="w-4 h-4" />
              <span>Back</span>
            </Button>
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-gradient-to-br from-primary to-chart-2 rounded-lg flex items-center justify-center">
                <Lock className="text-primary-foreground w-4 h-4" />
              </div>
              <span className="text-xl font-bold">SecureVault</span>
            </div>
            <div className="w-16"></div>
          </div>
        </div>
      </nav>

      <div className="flex min-h-screen">
        {/* Recovery Forms */}
        <div className="flex-1 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
          <div className="max-w-md w-full space-y-8">
            <div className="text-center">
              <h2 className="text-3xl font-bold">Account Recovery</h2>
              <p className="mt-2 text-muted-foreground">
                {step === "request" 
                  ? "Enter your email to receive a recovery code" 
                  : "Enter the code sent to your email and create a new password"}
              </p>
            </div>

            <Card className="border-border">
              {step === "request" ? (
                <>
                  <CardHeader>
                    <CardTitle>Recover Account</CardTitle>
                    <CardDescription>
                      We'll send a recovery code to your registered email address
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <form onSubmit={onRequestOTP} className="space-y-4">
                      <div>
                        <Label htmlFor="email">Email Address</Label>
                        <Input
                          id="email"
                          type="email"
                          value={email}
                          onChange={(e) => {
                            setEmail(e.target.value);
                            if (errors.email) {
                              setErrors(prev => {
                                const newErrors = { ...prev };
                                delete newErrors.email;
                                return newErrors;
                              });
                            }
                          }}
                          className="mt-1"
                          placeholder="your@email.com"
                        />
                        {errors.email && (
                          <p className="text-sm text-destructive mt-1">
                            {errors.email}
                          </p>
                        )}
                      </div>

                      <Button
                        type="submit"
                        className="w-full"
                        disabled={isLoading}
                      >
                        {isLoading ? (
                          <>
                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                            Sending Code...
                          </>
                        ) : (
                          <>
                            <Mail className="mr-2 w-4 h-4" />
                            Send Recovery Code
                          </>
                        )}
                      </Button>
                    </form>
                  </CardContent>
                </>
              ) : (
                <>
                  <CardHeader>
                    <CardTitle>Verify Recovery</CardTitle>
                    <CardDescription>
                      Enter the 6-digit code sent to {email} and create a new password
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <form onSubmit={onVerifyOTP} className="space-y-4">
                      <div>
                        <Label htmlFor="verifyEmail">Email Address</Label>
                        <Input
                          id="verifyEmail"
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          className="mt-1"
                          placeholder="your@email.com"
                        />
                        {errors.email && (
                          <p className="text-sm text-destructive mt-1">
                            {errors.email}
                          </p>
                        )}
                      </div>

                      <div>
                        <Label htmlFor="otp">Recovery Code</Label>
                        <Input
                          id="otp"
                          value={otp}
                          onChange={(e) => {
                            setOtp(e.target.value);
                            if (errors.otp) {
                              setErrors(prev => {
                                const newErrors = { ...prev };
                                delete newErrors.otp;
                                return newErrors;
                              });
                            }
                          }}
                          className="mt-1"
                          placeholder="Enter 6-digit code"
                          maxLength={6}
                        />
                        {errors.otp && (
                          <p className="text-sm text-destructive mt-1">
                            {errors.otp}
                          </p>
                        )}
                      </div>

                      <div>
                        <Label htmlFor="newPassword">New Password</Label>
                        <Input
                          id="newPassword"
                          type="password"
                          value={newPassword}
                          onChange={(e) => {
                            setNewPassword(e.target.value);
                            if (errors.newPassword) {
                              setErrors(prev => {
                                const newErrors = { ...prev };
                                delete newErrors.newPassword;
                                return newErrors;
                              });
                            }
                          }}
                          className="mt-1"
                          placeholder="Create a strong password"
                        />
                        {errors.newPassword && (
                          <p className="text-sm text-destructive mt-1">
                            {errors.newPassword}
                          </p>
                        )}
                      </div>

                      <div>
                        <Label htmlFor="confirmPassword">Confirm Password</Label>
                        <Input
                          id="confirmPassword"
                          type="password"
                          value={confirmPassword}
                          onChange={(e) => {
                            setConfirmPassword(e.target.value);
                            if (errors.confirmPassword) {
                              setErrors(prev => {
                                const newErrors = { ...prev };
                                delete newErrors.confirmPassword;
                                return newErrors;
                              });
                            }
                          }}
                          className="mt-1"
                          placeholder="Confirm your new password"
                        />
                        {errors.confirmPassword && (
                          <p className="text-sm text-destructive mt-1">
                            {errors.confirmPassword}
                          </p>
                        )}
                      </div>

                      <Button
                        type="submit"
                        className="w-full"
                        disabled={isLoading}
                      >
                        {isLoading ? (
                          <>
                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                            Resetting Password...
                          </>
                        ) : (
                          <>
                            <Lock className="mr-2 w-4 h-4" />
                            Reset Password
                          </>
                        )}
                      </Button>
                    </form>
                  </CardContent>
                </>
              )}

              <div className="p-6 pt-0">
                <Button variant="link" className="p-0 h-auto" onClick={() => setStep("request")}>
                  Back to email entry
                </Button>
              </div>
            </Card>
          </div>
        </div>

        {/* Info Section */}
        <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-primary/20 to-chart-2/20 items-center justify-center p-12">
          <div className="max-w-md text-center">
            <div className="w-20 h-20 bg-gradient-to-br from-primary to-chart-2 rounded-2xl flex items-center justify-center mx-auto mb-8">
              <Lock className="text-white w-10 h-10" />
            </div>
            <h3 className="text-2xl font-bold mb-4">
              Secure Account Recovery
            </h3>
            <p className="text-muted-foreground mb-8">
              Your biometric data is never used for account recovery. 
              Only your email and password are used for account access recovery.
            </p>
            <Alert className="bg-accent/50">
              <AlertDescription>
                <strong>Important:</strong> If you lose access to both your face biometrics 
                and email account, you will permanently lose access to your encrypted files.
              </AlertDescription>
            </Alert>
          </div>
        </div>
      </div>
    </div>
  );
}