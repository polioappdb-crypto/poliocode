"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { useToast } from "@/hooks/use-toast"
import { Loader2, Info, ArrowLeft } from "lucide-react"

export default function InfoCenterLogin() {
  const [password, setPassword] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const router = useRouter()
  const { toast } = useToast()

  // For now, we'll use a simple password check
  // Later you can integrate with Firebase or your preferred auth method
  const INFO_CENTER_PASSWORD = "info2323" // You can change this

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!password) {
      toast({
        title: "Password Required",
        description: "Please enter the information center password",
        variant: "destructive",
      })
      return
    }

    setIsLoading(true)

    try {
      // Simulate API call delay
      await new Promise(resolve => setTimeout(resolve, 1000))

      if (password === INFO_CENTER_PASSWORD) {
        // Store session info
        localStorage.setItem('infoCenterSession', JSON.stringify({
          isAuthenticated: true,
          loginTime: new Date().toISOString()
        }))

        toast({
          title: "Access Granted",
          description: "Welcome to Information Center",
        })

        router.push('/info-center/dashboard')
      } else {
        toast({
          title: "Access Denied",
          description: "Invalid password for information center",
          variant: "destructive",
        })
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

  return (
    <div className="bg-polio-primary">
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="w-full max-w-md">
          {/* Back button */}
          <div className="mb-6">
            <Button
              variant="ghost"
              onClick={() => router.push('/')}
              className="text-white hover:bg-white/10 p-2"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Main Login
            </Button>
          </div>

          {/* Information Center branding */}
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-green-500 to-green-700 rounded-2xl mb-4 shadow-xl">
              <Info className="w-8 h-8 text-white" />
            </div>
            <h2 className="text-2xl font-bold text-white mb-2 drop-shadow-lg">Information Center</h2>
            <p className="text-blue-100 text-sm drop-shadow-md">Secure access for information management</p>
          </div>
          
          {/* Login form */}
          <div 
            className="p-8 rounded-3xl shadow-2xl border border-white/20"
            style={{
              background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.1) 0%, rgba(255, 255, 255, 0.05) 100%)',
              backdropFilter: 'blur(25px) saturate(180%) brightness(110%)',
              boxShadow: '0 25px 45px rgba(0, 0, 0, 0.15), 0 0 0 1px rgba(255, 255, 255, 0.05), inset 0 1px 0 rgba(255, 255, 255, 0.1)'
            }}
          >
            <form onSubmit={handleLogin} className="space-y-6">
              <div className="text-center mb-6">
                <h3 className="text-xl font-bold text-white mb-2">Access Required</h3>
                <p className="text-blue-100 text-sm">Enter information center password</p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="password" className="text-sm font-medium text-white/90">Password</Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="Enter information center password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="h-12 bg-white/10 border-white/20 text-white placeholder:text-white/50 focus:bg-white/20 transition-all backdrop-blur-sm"
                />
              </div>

              <Button 
                type="submit" 
                className="w-full h-12 bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white font-semibold rounded-xl shadow-lg hover:shadow-xl transition-all duration-200 border-0" 
                disabled={isLoading}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                    Authenticating...
                  </>
                ) : (
                  <>
                    <Info className="mr-2 h-5 w-5" />
                    Access Information Center
                  </>
                )}
              </Button>
            </form>
          </div>

          {/* Help text */}
          <div className="text-center mt-6">
            <p className="text-blue-100/80 text-xs">
              Restricted access for authorized information personnel only
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}