import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import FaceEnrollment from "@/components/face-enrollment";

export default function FaceEnrollmentPage() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();

  if (!user) {
    setLocation("/auth");
    return null;
  }

  // If user has already completed face enrollment, redirect to dashboard
  if (user.faceEnrolled) {
    setLocation("/");
    return null;
  }

  const onEnrollmentComplete = () => {
    setLocation("/");
  };

  return (
    <div className="min-h-screen bg-background">
      <FaceEnrollment user={user} onComplete={onEnrollmentComplete} />
    </div>
  );
}