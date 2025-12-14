import { Bell, LogIn, LogOut, UserCircle } from "lucide-react";
import { Button } from "../ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "../ui/avatar";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { NavigationMenuDemo } from "./NavMenu";

export function Header() {
  const navigate = useNavigate();
  const { userProfile, loading, signOutUser } = useAuth();
  const isAuthenticated = !!userProfile;

  const handleSignIn = () => {
    navigate("/signin");
  };

  const handleSignUp = () => {
    navigate("/signup");
  };

  const handleDashboard = () => {
    if (!userProfile) return;

    const role = userProfile.role?.toUpperCase() || '';
    const isAdmin = role === 'ADMIN' ||
      role === 'ADMIN_LEVEL_1' ||
      role === 'ADMIN_LEVEL_2' ||
      role === 'ADMIN_LEVEL_3' ||
      role.startsWith('ADMIN_');

    if (isAdmin) {
      navigate("/admindashboard");
    } else {
      navigate("/dashboard");
    }
  };

  const handleLogout = async () => {
    try {
      await signOutUser();
      navigate("/");
    } catch (error) {
      console.error("Error signing out:", error);
    }
  };

  return (
    <header className="bg-background border-b border-border px-6 py-4 sticky top-0 z-50">
      <div className="flex items-center justify-between max-w-7xl mx-auto">
        {/* App Name */}
        <div
          className="flex items-center space-x-2 cursor-pointer"
          onClick={() => navigate("/")}
        >
          <div className="w-8 h-8 bg-primary rounded-md flex items-center justify-center">
            <span className="text-primary-foreground font-bold text-sm">AB</span>
          </div>
          <h1 className="text-xl font-bold text-foreground">Agro-Bridge</h1>
        </div>

        {/* Center Navigation Menu - Show for all public pages (guests and logged-in users) */}
        <div className="hidden md:flex items-center flex-1 justify-center">
          <NavigationMenuDemo />
        </div>

        {/* Right Side Controls */}
        <div className="flex items-center space-x-4">
          {loading ? (
            <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          ) : isAuthenticated ? (
            <>
              {/* Notifications - Only for logged-in users */}
              <Button variant="ghost" className="relative h-10 w-10">
                <Bell className="w-5 h-5" />
                {/* You can add notification count badge here */}
              </Button>

              {/* User Profile */}
              <Button
                variant="ghost"
                onClick={handleDashboard}
                className="flex items-center space-x-2"
              >
                <Avatar className="h-8 w-8">
                  <AvatarImage src="" alt={userProfile?.firstName} />
                  <AvatarFallback>
                    {userProfile?.firstName?.[0]}{userProfile?.lastName?.[0]}
                  </AvatarFallback>
                </Avatar>
                <span className="hidden sm:inline text-sm font-medium">
                  {userProfile?.firstName} {userProfile?.lastName}
                </span>
              </Button>

              {/* Logout Button */}
              <Button
                variant="ghost"
                onClick={handleLogout}
                className="flex items-center space-x-2"
                title="Logout"
              >
                <LogOut className="w-4 h-4" />
                <span className="hidden sm:inline">Logout</span>
              </Button>
            </>
          ) : (
            <>
              {/* Sign In and Sign Up buttons for guests */}
              <Button
                onClick={handleSignIn}
                variant="ghost"
                className="flex items-center space-x-2"
              >
                <LogIn className="w-4 h-4" />
                <span className="hidden sm:inline">Sign In</span>
              </Button>
              <Button
                onClick={handleSignUp}
                variant="default"
                className="flex items-center space-x-2"
              >
                <UserCircle className="w-4 h-4" />
                <span className="hidden sm:inline">Sign Up</span>
              </Button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}