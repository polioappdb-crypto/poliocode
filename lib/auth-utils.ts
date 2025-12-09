// Team credential generation for Firestore-only teams
// Teams no longer use Firebase Authentication

export const generateTeamCredentials = (teamName: string, attempt: number = 0) => {
  const cleanTeamName = teamName.toLowerCase().replace(/\s+/g, "")
  const randomSuffix = Math.random().toString(36).substring(2, 8)
  const attemptSuffix = attempt > 0 ? attempt.toString() : ""
  
  return {
    email: `${cleanTeamName}${attemptSuffix}@polioapp.local`,
    password: `team${randomSuffix}`,
    displayName: teamName,
  }
}

// Remove Firebase Auth creation for teams - teams are Firestore-only
// This function is no longer needed but kept for backward compatibility
export const createTeamAccount = async (teamData: any, credentials: any) => {
  // Teams no longer create Firebase Auth accounts
  // They only exist in Firestore with credentials stored in the document
  return {
    uid: null, // No Firebase Auth UID
    email: credentials.email,
    password: credentials.password,
  }
}
