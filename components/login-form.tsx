"use client"

import type React from "react"
import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Checkbox } from "@/components/ui/checkbox"
import { useAuth } from "@/components/auth-provider"
import { useToast } from "@/hooks/use-toast"
import { authenticateTeam } from "@/lib/team-auth"
import { Loader2, Info, UserPlus, LogIn, Droplet } from "lucide-react"

export function LoginForm() {
  const [activeMode, setActiveMode] = useState<'login' | 'register'>('login')
  const [loginData, setLoginData] = useState({ email: "", password: "" })
  const [registerData, setRegisterData] = useState({
    email: "",
    password: "",
    confirmPassword: "",
    name: "",
    role: "citizen" as "citizen", // Only citizen allowed
  })
  const [isLoading, setIsLoading] = useState(false)
  const [isTeamLogin, setIsTeamLogin] = useState(false) // New checkbox state
  const { login, register } = useAuth()
  const router = useRouter()
  const { toast } = useToast()

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!loginData.email || !loginData.password) {
      toast({
        title: "Missing Information",
        description: "Please fill in all fields",
        variant: "destructive",
      })
      return
    }

    setIsLoading(true)

    try {
      if (isTeamLogin) {
        // Handle team authentication
        const result = await authenticateTeam(loginData.email, loginData.password)
        
        if (result.success && result.team) {
          toast({
            title: "Team Login Successful",
            description: `Welcome ${result.team.name}!`,
          })
          
          // Store team info in localStorage for the session
          localStorage.setItem('teamSession', JSON.stringify({
            id: result.team.id,
            name: result.team.name,
            members: result.team.members,
            isTeam: true
          }))
          
          // Redirect to worker dashboard
          router.push('/worker')
        } else {
          toast({
            title: "Login Failed",
            description: result.error || "Invalid team credentials",
            variant: "destructive",
          })
        }
      } else {
        // Handle regular user authentication via Firebase Auth
        const success = await login(loginData.email, loginData.password)
        if (!success) {
          // Error messages are now handled by AuthProvider
          return
        }
      }
    } catch (error) {
      toast({
        title: "Login Failed",
        description: "An error occurred during login",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!registerData.email || !registerData.password || !registerData.name) {
      toast({
        title: "Missing Information",
        description: "Please fill in all required fields",
        variant: "destructive",
      })
      return
    }

    if (registerData.password !== registerData.confirmPassword) {
      toast({
        title: "Password Mismatch",
        description: "Passwords do not match",
        variant: "destructive",
      })
      return
    }

    setIsLoading(true)

    try {
      const success = await register(registerData.email, registerData.password, {
        name: registerData.name,
        role: "citizen", // Always citizen
      })

      if (!success) {
        // Error messages are now handled by AuthProvider
        return
      }
    } catch (error) {
      // Error messages are now handled by AuthProvider
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="w-full max-w-md mx-auto">
      {/* App branding */}
      <div className="text-center mb-8">
        <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-blue-500 to-blue-700 rounded-2xl mb-4 shadow-xl">
          <Droplet className="w-8 h-8 text-white" />
        </div>
        <h2 className="text-2xl font-bold text-white mb-2 drop-shadow-lg">Welcome Back</h2>
        <p className="text-blue-100 text-sm drop-shadow-md">Access your vaccination dashboard</p>
      </div>
      
      {/* Main form card with glassmorphism */}
      <div 
        className="p-8 rounded-3xl shadow-2xl border border-white/20"
        style={{
          background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.1) 0%, rgba(255, 255, 255, 0.05) 100%)',
          backdropFilter: 'blur(25px) saturate(180%) brightness(110%)',
          boxShadow: '0 25px 45px rgba(0, 0, 0, 0.15), 0 0 0 1px rgba(255, 255, 255, 0.05), inset 0 1px 0 rgba(255, 255, 255, 0.1)'
        }}
      >
        {activeMode === 'login' ? (
          // Login Form
          <form onSubmit={handleLogin} className="space-y-6">
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="login-email" className="text-sm font-medium text-white/90">Email Address</Label>
                <Input
                  id="login-email"
                  type="email"
                  placeholder="Enter your email"
                  value={loginData.email}
                  onChange={(e) => setLoginData({ ...loginData, email: e.target.value })}
                  required
                  className="h-12 bg-white/10 border-white/20 text-white placeholder:text-white/50 focus:bg-white/20 transition-all backdrop-blur-sm"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="login-password" className="text-sm font-medium text-white/90">Password</Label>
                <Input
                  id="login-password"
                  type="password"
                  placeholder="Enter your password"
                  value={loginData.password}
                  onChange={(e) => setLoginData({ ...loginData, password: e.target.value })}
                  required
                  className="h-12 bg-white/10 border-white/20 text-white placeholder:text-white/50 focus:bg-white/20 transition-all backdrop-blur-sm"
                />
              </div>

              {/* Team login checkbox */}
              <div className="flex items-center space-x-3 p-4 bg-white/5 rounded-xl border border-white/10">
                <Checkbox
                  id="team-login"
                  checked={isTeamLogin}
                  onCheckedChange={(checked) => setIsTeamLogin(checked as boolean)}
                  className="border-white/30 data-[state=checked]:bg-blue-500 data-[state=checked]:border-blue-500"
                />
                <Label
                  htmlFor="team-login"
                  className="text-sm font-medium text-white/80 cursor-pointer"
                >
                  Sign in as team/worker
                </Label>
              </div>
            </div>

            <Button 
              type="submit" 
              className="w-full h-12 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white font-semibold rounded-xl shadow-lg hover:shadow-xl transition-all duration-200 border-0" 
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                  Signing In...
                </>
              ) : (
                <>
                  <LogIn className="mr-2 h-5 w-5" />
                  Sign In
                </>
              )}
            </Button>

            {/* Register link */}
            <div className="text-center pt-4 border-t border-white/10">
              <p className="text-white/70 text-sm">
                Don't have an account?{' '}
                <button
                  type="button"
                  onClick={() => setActiveMode('register')}
                  className="text-blue-300 hover:text-blue-200 font-medium underline transition-colors"
                >
                  Register as a citizen
                </button>
              </p>
            </div>
          </form>
        ) : (
          // Register Form
          <form onSubmit={handleRegister} className="space-y-6">
            <div className="text-center mb-6">
              <h3 className="text-xl font-bold text-white mb-2">Create Account</h3>
              <p className="text-blue-100 text-sm">Register as a citizen to track vaccinations</p>
            </div>

            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="register-name" className="text-sm font-medium text-white/90">Full Name</Label>
                <Input
                  id="register-name"
                  placeholder="Enter your full name"
                  value={registerData.name}
                  onChange={(e) => setRegisterData({ ...registerData, name: e.target.value })}
                  required
                  className="h-12 bg-white/10 border-white/20 text-white placeholder:text-white/50 focus:bg-white/20 transition-all backdrop-blur-sm"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="register-email" className="text-sm font-medium text-white/90">Email Address</Label>
                <Input
                  id="register-email"
                  type="email"
                  placeholder="Enter your email"
                  value={registerData.email}
                  onChange={(e) => setRegisterData({ ...registerData, email: e.target.value })}
                  required
                  className="h-12 bg-white/10 border-white/20 text-white placeholder:text-white/50 focus:bg-white/20 transition-all backdrop-blur-sm"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="register-password" className="text-sm font-medium text-white/90">Password</Label>
                <Input
                  id="register-password"
                  type="password"
                  placeholder="Create password"
                  value={registerData.password}
                  onChange={(e) => setRegisterData({ ...registerData, password: e.target.value })}
                  required
                  className="h-12 bg-white/10 border-white/20 text-white placeholder:text-white/50 focus:bg-white/20 transition-all backdrop-blur-sm"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="confirm-password" className="text-sm font-medium text-white/90">Confirm Password</Label>
                <Input
                  id="confirm-password"
                  type="password"
                  placeholder="Confirm password"
                  value={registerData.confirmPassword}
                  onChange={(e) => setRegisterData({ ...registerData, confirmPassword: e.target.value })}
                  required
                  className="h-12 bg-white/10 border-white/20 text-white placeholder:text-white/50 focus:bg-white/20 transition-all backdrop-blur-sm"
                />
              </div>
            </div>

            <Button 
              type="submit" 
              className="w-full h-12 bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white font-semibold rounded-xl shadow-lg hover:shadow-xl transition-all duration-200 border-0" 
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                  Creating Account...
                </>
              ) : (
                <>
                  <UserPlus className="mr-2 h-5 w-5" />
                  Create Account
                </>
              )}
            </Button>

            {/* Login link */}
            <div className="text-center pt-4 border-t border-white/10">
              <p className="text-white/70 text-sm">
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => setActiveMode('login')}
                  className="text-blue-300 hover:text-blue-200 font-medium underline transition-colors"
                >
                  Sign in here
                </button>
              </p>
            </div>
          </form>
        )}
      </div>

      {/* Help text */}
      <div className="text-center mt-6">
        <p className="text-blue-100/80 text-xs">
          {isTeamLogin && activeMode === 'login' 
            ? "Workers: Use credentials provided by your supervisor" 
            : "Secure access to vaccination management system"
          }
        </p>
      </div>

      {/* Information Center Link */}
      <div className="text-center mt-4">
        <button
          type="button"
          onClick={() => router.push('/info-center')}
          className="text-blue-200 hover:text-blue-100 text-sm font-medium underline transition-colors"
        >
          Information Center Login
        </button>
      </div>
    </div>
  )
}
