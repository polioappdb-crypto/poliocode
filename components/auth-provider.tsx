"use client"

import type React from "react"
import { createContext, useContext, useState, useEffect } from "react"
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  type User as FirebaseUser,
} from "firebase/auth"
import { doc, getDoc, setDoc } from "firebase/firestore"
import { auth, db } from "@/lib/firebase"
import { toast } from "@/hooks/use-toast"

interface User {
  uid: string
  name: string
  role: "supervisor" | "worker" | "citizen"
  email: string
  teamId?: string
}

interface AuthContextType {
  user: User | null
  firebaseUser: FirebaseUser | null
  login: (email: string, password: string) => Promise<boolean>
  register: (email: string, password: string, userData: Partial<User>) => Promise<boolean>
  logout: () => Promise<void>
  isLoading: boolean
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setFirebaseUser(firebaseUser)

      if (firebaseUser) {
        // Get user profile from Firestore
        const userDoc = await getDoc(doc(db, "users", firebaseUser.uid))
        if (userDoc.exists()) {
          const userData = userDoc.data()
          setUser({
            uid: firebaseUser.uid,
            name: userData.name || firebaseUser.email?.split("@")[0] || "",
            role: userData.role,
            email: firebaseUser.email || "",
            teamId: userData.teamId,
          })
        }
      } else {
        setUser(null)
      }

      setIsLoading(false)
    })

    return () => unsubscribe()
  }, [])

  const login = async (email: string, password: string): Promise<boolean> => {
    try {
      // Show loading toast
      toast({
        title: "Signing In...",
        description: "Verifying your credentials",
        duration: 2000,
      })
      
      const userCredential = await signInWithEmailAndPassword(auth, email, password)
      
      toast({
        title: "Login Successful",
        description: "Welcome back!",
        duration: 3000,
      })
      
      return true
    } catch (error: any) {
      console.error("Login error:", error)
      
      // Show specific error messages
      let errorTitle = "Login Failed"
      let errorDescription = "Please check your credentials and try again"
      
      if (error.code === 'auth/user-not-found') {
        errorTitle = "User Not Found"
        errorDescription = "No account found with this email address"
      } else if (error.code === 'auth/wrong-password') {
        errorTitle = "Incorrect Password"
        errorDescription = "The password you entered is incorrect"
      } else if (error.code === 'auth/invalid-email') {
        errorTitle = "Invalid Email"
        errorDescription = "Please enter a valid email address"
      } else if (error.code === 'auth/user-disabled') {
        errorTitle = "Account Disabled"
        errorDescription = "This account has been disabled. Contact support."
      } else if (error.code === 'auth/too-many-requests') {
        errorTitle = "Too Many Attempts"
        errorDescription = "Too many failed login attempts. Please try again later."
      } else if (error.code === 'auth/network-request-failed') {
        errorTitle = "Network Error"
        errorDescription = "Please check your internet connection and try again"
      }
      
      toast({
        title: errorTitle,
        description: errorDescription,
        variant: "destructive",
        duration: 5000,
      })
      
      return false
    }
  }

  const register = async (email: string, password: string, userData: Partial<User>): Promise<boolean> => {
    try {
      // Show loading toast
      toast({
        title: "Creating Account...",
        description: "Setting up your new account",
        duration: 2000,
      })
      
      const userCredential = await createUserWithEmailAndPassword(auth, email, password)

      // Show profile creation toast
      toast({
        title: "Creating Profile...",
        description: "Setting up your user profile",
        duration: 2000,
      })

      // Create user profile in Firestore
      await setDoc(doc(db, "users", userCredential.user.uid), {
        name: userData.name || email.split("@")[0],
        role: userData.role || "citizen",
        email: email,
        teamId: userData.teamId || null,
        createdAt: new Date(),
        updatedAt: new Date(),
      })

      toast({
        title: "Account Created Successfully",
        description: "Welcome to the Polio Care system!",
        duration: 4000,
      })

      return true
    } catch (error: any) {
      console.error("Registration error:", error)
      
      // Show specific error messages
      let errorTitle = "Registration Failed"
      let errorDescription = "Unable to create account. Please try again."
      
      if (error.code === 'auth/email-already-in-use') {
        errorTitle = "Email Already Registered"
        errorDescription = "An account with this email already exists. Try logging in instead."
      } else if (error.code === 'auth/weak-password') {
        errorTitle = "Weak Password"
        errorDescription = "Password should be at least 6 characters long"
      } else if (error.code === 'auth/invalid-email') {
        errorTitle = "Invalid Email"
        errorDescription = "Please enter a valid email address"
      } else if (error.code === 'auth/operation-not-allowed') {
        errorTitle = "Registration Disabled"
        errorDescription = "Email/password registration is not enabled. Contact administrator."
      } else if (error.code === 'auth/network-request-failed') {
        errorTitle = "Network Error"
        errorDescription = "Please check your internet connection and try again"
      }
      
      toast({
        title: errorTitle,
        description: errorDescription,
        variant: "destructive",
        duration: 5000,
      })
      
      return false
    }
  }

  const logout = async (): Promise<void> => {
    try {
      await signOut(auth)
      setUser(null)
      setFirebaseUser(null)
    } catch (error) {
      console.error("Logout error:", error)
    }
  }

  return (
    <AuthContext.Provider value={{ user, firebaseUser, login, register, logout, isLoading }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider")
  }
  return context
}
