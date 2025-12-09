"use client"

import { useState, useEffect } from "react"
import { Droplet } from "lucide-react"
import Image from "next/image"

interface SplashScreenProps {
  onComplete: () => void
}

export function SplashScreen({ onComplete }: SplashScreenProps) {
  const [isVisible, setIsVisible] = useState(true)
  const [progress, setProgress] = useState(0)
  const [showContent, setShowContent] = useState(false)
  const [imageLoaded, setImageLoaded] = useState(false)
  const [showFallback, setShowFallback] = useState(false)

  // Delay content rendering to avoid hydration mismatch
  useEffect(() => {
    setShowContent(true)
    
    // Show fallback after 3 seconds if image hasn't loaded
    const fallbackTimer = setTimeout(() => {
      if (!imageLoaded) {
        setShowFallback(true)
        setImageLoaded(true) // Proceed with animation
      }
    }, 3000)
    
    return () => clearTimeout(fallbackTimer)
  }, [])

  useEffect(() => {
    // Only start progress animation when image is loaded or fallback is shown
    if (!imageLoaded && !showFallback) return
    
    // Animate progress bar
    const progressInterval = setInterval(() => {
      setProgress((prev: number) => {
        if (prev >= 100) {
          clearInterval(progressInterval)
          // Fade out after completion
          setTimeout(() => {
            setIsVisible(false)
            setTimeout(onComplete, 500) // Complete after fade out
          }, 800)
          return 100
        }
        return prev + 3 // Faster progress since image is ready
      })
    }, 40) // Smoother animation

    return () => clearInterval(progressInterval)
  }, [imageLoaded, showFallback, onComplete])

  const handleImageLoad = () => {
    setImageLoaded(true)
  }

  const handleImageError = () => {
    console.warn('Background image failed to load, using fallback')
    setShowFallback(true)
    setImageLoaded(true) // Proceed anyway
  }

  if (!isVisible) return null

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* Optimized background image with Next.js Image */}
      {!showFallback && (
        <Image
          src="/bg1.png"
          alt="Background"
          fill
          priority
          quality={85}
          sizes="100vw"
          className="object-cover"
          onLoad={handleImageLoad}
          onError={handleImageError}
        />
      )}
      
      {/* Fallback gradient background */}
      {showFallback && (
        <div 
          className="absolute inset-0"
          style={{
            background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.8) 0%, rgba(99, 102, 241, 0.7) 50%, rgba(139, 92, 246, 0.8) 100%)'
          }}
        />
      )}
      
      {/* Blue overlay with blur effect */}
      <div 
        className="absolute inset-0 z-10"
        style={{
          background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.6) 0%, rgba(99, 102, 241, 0.5) 100%)'
        }}
      />
      <div className="absolute inset-0 bg-black/10 backdrop-blur-sm z-20" />
      
      {/* Centered content */}
      <div className="relative z-10 min-h-screen flex flex-col items-center justify-center p-4">
        {/* App icon with beautiful animation */}
        <div className="mb-8 relative">
          <div className="absolute inset-0 bg-gradient-to-r from-blue-400 via-blue-500 to-blue-600 rounded-full opacity-20 animate-pulse scale-150" />
          <div className="relative bg-gradient-to-br from-blue-500 to-blue-700 w-24 h-24 sm:w-32 sm:h-32 rounded-full flex items-center justify-center shadow-2xl transform rotate-12 hover:rotate-0 transition-transform duration-1000">
            <Droplet className="w-12 h-12 sm:w-16 sm:h-16 text-white drop-shadow-lg animate-bounce" />
          </div>
        </div>

        {/* App name with beautiful typography */}
        <div className="text-center mb-12">
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold bg-gradient-to-r from-blue-600 via-blue-700 to-blue-800 bg-clip-text text-transparent mb-4 drop-shadow-sm">
            Polio Care
          </h1>
          <p className="text-lg sm:text-xl text-blue-100 font-medium drop-shadow-md tracking-wide">
            Campaign Management System
          </p>
          <div className="mt-6 w-32 h-1 bg-gradient-to-r from-transparent via-blue-400 to-transparent mx-auto rounded-full" />
        </div>

        {/* Progress bar */}
        <div className="w-full max-w-md px-4">
          <div className="relative bg-white/10 backdrop-blur-sm rounded-full h-2 overflow-hidden">
            <div 
              className="absolute left-0 top-0 h-full bg-gradient-to-r from-blue-400 to-blue-600 rounded-full transition-all duration-200 ease-out"
              style={{ width: `${progress}%` }}
            />
          </div>
          <p className="text-center text-blue-100 text-sm mt-4 font-medium">
            Loading... {progress}%
          </p>
        </div>

        {/* Floating particles animation - only render after mount */}
        {showContent && (
          <div className="absolute inset-0 overflow-hidden pointer-events-none">
            <div className="absolute w-2 h-2 bg-blue-300/30 rounded-full" style={{left: '20%', top: '30%', animation: 'float 3.5s ease-in-out infinite'}} />
            <div className="absolute w-2 h-2 bg-blue-300/30 rounded-full" style={{left: '80%', top: '20%', animation: 'float 4s ease-in-out infinite 0.5s'}} />
            <div className="absolute w-2 h-2 bg-blue-300/30 rounded-full" style={{left: '60%', top: '70%', animation: 'float 3.2s ease-in-out infinite 1s'}} />
            <div className="absolute w-2 h-2 bg-blue-300/30 rounded-full" style={{left: '15%', top: '85%', animation: 'float 4.2s ease-in-out infinite 1.5s'}} />
            <div className="absolute w-2 h-2 bg-blue-300/30 rounded-full" style={{left: '90%', top: '50%', animation: 'float 3.8s ease-in-out infinite 2s'}} />
            <div className="absolute w-2 h-2 bg-blue-300/30 rounded-full" style={{left: '45%', top: '10%', animation: 'float 4.5s ease-in-out infinite 2.5s'}} />
          </div>
        )}
      </div>
    </div>
  )
}