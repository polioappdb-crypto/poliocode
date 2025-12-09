"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { LoginForm } from "@/components/login-form"
import { SplashScreen } from "@/components/splash-screen"
import { useAuth } from "@/components/auth-provider"
import { Loader2 } from "lucide-react"

export default function HomePage() {
  const { user, isLoading } = useAuth()
  const router = useRouter()
  const [showSplash, setShowSplash] = useState(true)

  useEffect(() => {
    if (user && !isLoading) {
      router.push(`/${user.role}`)
    }
  }, [user, isLoading, router])

  // Show splash screen first
  if (showSplash) {
    return <SplashScreen onComplete={() => setShowSplash(false)} />
  }

  if (isLoading) {
    return (
      <div className="bg-polio-primary">
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-center glass-effect p-8 rounded-2xl">
            <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-white" />
            <p className="text-white/90">Loading...</p>
          </div>
        </div>
      </div>
    )
  }

  if (user) {
    return null // Will redirect
  }

  return (
    <div className="bg-polio-primary">
      {/* Main content */}
      <div className="relative z-10 min-h-screen flex items-center justify-center p-4">
        <LoginForm />
      </div>
    </div>
  )
}
