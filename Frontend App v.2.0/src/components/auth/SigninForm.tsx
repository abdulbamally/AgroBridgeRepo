import { useEffect, useState } from "react";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../ui/card";
import { Loader2 } from "lucide-react";
import { ImageWithFallback } from "../figma/ImageWithFallback";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext"


export function SigninForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const navigate = useNavigate();
  const { signInWithEmail, userProfile, loading, clearError, error } = useAuth();


  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearError();


    try {
      const profile = await signInWithEmail(email, password);
      console.log(profile)

    } catch (err) {
      // error is already set in context, you can log or ignore here
    }
  };

  useEffect(() => {
    if (userProfile) {
      const role = userProfile.role?.toUpperCase() || '';
      console.log('Sign-in redirect check - User role:', role);

      // Check if user is an admin (ADMIN, ADMIN_LEVEL_1, ADMIN_LEVEL_2, ADMIN_LEVEL_3)
      const isAdmin = role === 'ADMIN' ||
        role === 'ADMIN_LEVEL_1' ||
        role === 'ADMIN_LEVEL_2' ||
        role === 'ADMIN_LEVEL_3' ||
        role.startsWith('ADMIN_');

      console.log('Sign-in redirect check - Is admin:', isAdmin);

      if (isAdmin) {
        console.log('Redirecting to admin dashboard');
        navigate('/admindashboard');
      } else {
        console.log('Redirecting to user dashboard');
        navigate('/dashboard');
      }
    }
  }, [userProfile, navigate]);
  // ... rest of your component JSX remains the same ...
  return (
    <div className="min-h-screen flex">
      {/* Left Panel - Agricultural Community Image */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden bg-gradient-to-br from-green-50 to-green-100">
        <div className="absolute inset-0 bg-green-900/10" />
        <ImageWithFallback
          src="https://images.unsplash.com/photo-1680696658161-382917524817?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxmYXJtZXJzJTIwY3VzdG9tZXJzJTIwc3VwcGxpZXJzJTIwYWdyaWN1bHR1cmFsJTIwY29tbXVuaXR5JTIwd29ya2luZyUyMHRvZ2V0aGVyJTIwaGFwcHl8ZW58MXx8fHwxNzU2MDkwODQ1fDA&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral"
          alt="Agricultural community working together"
          className="absolute inset-0 w-full h-full object-cover"
        />

        {/* Agricultural pattern overlay */}
        <div className="absolute inset-0 opacity-10">
          <div className="w-full h-full" style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23000000' fill-opacity='0.1'%3E%3Cpath d='M30 30c0-16.569 13.431-30 30-30v60c-16.569 0-30-13.431-30-30zM0 30c0-16.569 13.431-30 30-30v60C13.431 60 0 46.569 0 30z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
            backgroundSize: '60px 60px'
          }} />
        </div>

        <div className="relative z-10 flex flex-col justify-center items-center text-white p-12">
          <div className="text-center space-y-6">
            <h2 className="text-4xl font-bold">Welcome Back to Agro-Bridge</h2>
            <p className="text-xl opacity-90">
              Continue connecting with the agricultural community
            </p>
            <div className="bg-white/20 backdrop-blur-sm rounded-lg p-4 mt-8">
              <p className="text-sm opacity-80">Demo Credentials:</p>
              <p className="text-sm">Email: demo@agro-bridge.com</p>
              <p className="text-sm">Password: demo123</p>
            </div>
          </div>
        </div>
      </div>

      {/* Right Panel - Sign In Form */}
      <div className=" w-full lg:w-1/2 flex items-center justify-center p-8 bg-gradient-to-r from-gray-800 via-gray-600 to-gray-950 ">
      <div className="bg-gray-900 border border-gray-500 backdrop-blur-lg rounded-xl  w-full h-full flex items-center justify-center">
        <Card className="w-full max-w-md">
          <CardHeader>
            <div className="flex items-center space-x-2 mb-4">
              <div className="w-8 h-8 bg-primary rounded-md flex items-center justify-center">
                <span className="text-primary-foreground font-bold text-sm">AB</span>
              </div>
              <CardTitle className="text-green-900" >Agro-Bridge</CardTitle>
            </div>
            <CardDescription>
              Sign in to your agricultural community account
            </CardDescription>
          </CardHeader>

          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email"
                  required
                  className='bg-green-100'
                />
              </div>

              <div>
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  required
                  className='bg-green-100'

                />
              </div>

              {error && (
                <div className="text-destructive text-sm">{error}</div>
              )}

              <Button
                type="submit"
                className="w-full bg-green-900 hover:bg-green-700 "
                disabled={loading}
              >
                {loading && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
                {loading ? "Signing In..." : "Sign In"}
              </Button>

              <div className="text-center">
                <Button variant="link" className="text-sm text-muted-foreground">
                  Forgot your password?
                </Button>
              </div>

              <div className="text-center text-sm text-muted-foreground">
                Don't have an account?{" "}
                <a href="/signup" className="text-primary hover:underline">
                  Sign up
                </a>
              </div>
            </form>
          </CardContent>
        </Card>

      </div>
      </div>
    </div>
  );
}







