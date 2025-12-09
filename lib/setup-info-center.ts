/**
 * One-time setup script for Information Center
 * Run this once to initialize the database
 */

import { doc, setDoc, serverTimestamp } from "firebase/firestore"
import { db } from "./firebase"

export const setupInfoCenter = async () => {
  try {
    // Create info center credentials
    await setDoc(doc(db, "info_center_auth", "credentials"), {
      password: "info2323", // Updated to match your preferred password
      isActive: true,
      createdAt: serverTimestamp(),
      lastLogin: null,
      description: "Information Center Authentication"
    })

    console.log("✅ Information Center setup completed successfully!")
    
    return {
      success: true,
      message: "Database initialized for Information Center"
    }
  } catch (error) {
    console.error("❌ Error setting up Information Center:", error)
    return {
      success: false,
      error: error
    }
  }
}

// Uncomment and run this function once to setup the database
// setupInfoCenter()