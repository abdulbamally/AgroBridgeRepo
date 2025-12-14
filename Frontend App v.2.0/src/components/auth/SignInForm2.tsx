
import { useState } from "react";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../ui/card";
import { Loader2 } from "lucide-react";
import { ImageWithFallback } from "../figma/ImageWithFallback";
import { getAuth, signInWithCustomToken } from 'firebase/auth';
import { useNavigate } from "react-router-dom";


interface SigninFormProps {
  onSuccess: (user: {
    id: string;
    accountType: string;
    firstName: string;
    surname: string;
    email: string;
  }) => void;
}

export function SigninForm({ onSuccess }: SigninFormProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate()

  const auth = getAuth();
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");

    try {
      const response = await fetch(import.meta.env.VITE_SIGNIN_API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

       if (!response.ok) {
        const errorText = await response.text();
        let errorMessage = 'Failed to get custom token. The server responded with an error.';
        try {
          const errorData = JSON.parse(errorText);
          errorMessage = errorData.error || errorMessage;
        } catch (parseError) {
          errorMessage = `Server responded with status ${response.status}: ${errorText || 'No response body'}`;
        }
        throw new Error(errorMessage);
      }

       const { customToken } = await response.json();

      if (!customToken) {
        throw new Error('No custom token received from the server.');
      }

      await signInWithCustomToken(auth, customToken);
      navigate('/dashboard');

    } catch (err: any) {
      setError(err.message || "Sign in failed. Please try again.");
      setIsLoading(false);
    }
  };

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
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8 bg-background">
        <Card className="w-full max-w-md">
          <CardHeader>
            <div className="flex items-center space-x-2 mb-4">
              <div className="w-8 h-8 bg-primary rounded-md flex items-center justify-center">
                <span className="text-primary-foreground font-bold text-sm">AB</span>
              </div>
              <CardTitle>Agro-Bridge</CardTitle>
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
                />
              </div>
              
              {error && (
                <div className="text-destructive text-sm">{error}</div>
              )}
              
              <Button
                type="submit"
                className="w-full"
                disabled={isLoading}
              >
                {isLoading && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
                {isLoading ? "Signing In..." : "Sign In"}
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
  );
}