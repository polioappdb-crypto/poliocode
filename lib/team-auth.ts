import { collection, query, where, getDocs } from "firebase/firestore"
import { db } from "./firebase"

export interface TeamCredentials {
  email: string
  password: string
}

export interface TeamLoginResult {
  success: boolean
  team?: {
    id: string
    name: string
    members: string[]
    status: string
    loginCredentials: TeamCredentials
  }
  error?: string
}

/**
 * Authenticate team using stored credentials in Firestore
 * Teams don't use Firebase Auth - they have simple credentials stored in Firestore
 */
export const authenticateTeam = async (email: string, password: string): Promise<TeamLoginResult> => {
  try {
    // Query teams with matching email
    const teamsSnapshot = await getDocs(
      query(
        collection(db, "teams"),
        where("loginCredentials.email", "==", email)
      )
    )
    
    if (teamsSnapshot.empty) {
      return {
        success: false,
        error: "Invalid team credentials"
      }
    }

    // Check password
    const teamDoc = teamsSnapshot.docs[0]
    const teamData = teamDoc.data()

    if (teamData.loginCredentials.password !== password) {
      return {
        success: false,
        error: "Invalid team credentials"
      }
    }

    // Check if team is active
    if (teamData.status !== "active") {
      return {
        success: false,
        error: "Team account is inactive"
      }
    }

    return {
      success: true,
      team: {
        id: teamDoc.id,
        name: teamData.name,
        members: teamData.members,
        status: teamData.status,
        loginCredentials: teamData.loginCredentials
      }
    }

  } catch (error) {
    console.error("Team authentication error:", error)
    return {
      success: false,
      error: "Authentication failed"
    }
  }
}

/**
 * Check if an email belongs to a team (to route login properly)
 */
export const isTeamEmail = async (email: string): Promise<boolean> => {
  try {
    const teamsSnapshot = await getDocs(
      query(
        collection(db, "teams"),
        where("loginCredentials.email", "==", email)
      )
    )
    
    return !teamsSnapshot.empty
  } catch (error) {
    console.error("Error checking team email:", error)
    return false
  }
}