import { getDocs, collection, updateDoc, doc } from "firebase/firestore"
import { db } from "./firebase"
import { generateTeamCredentials } from "./auth-utils"

/**
 * Migration utility to add loginCredentials to existing teams
 * Run this once if you have teams created with the old system
 */
export const migrateExistingTeams = async () => {
  try {
    console.log('🔄 Starting team migration...')
    
    // Get all teams
    const teamsSnapshot = await getDocs(collection(db, "teams"))
    
    if (teamsSnapshot.empty) {
      console.log('✅ No teams found to migrate')
      return
    }

    console.log(`📝 Found ${teamsSnapshot.size} teams to check`)
    
    let migrated = 0
    
    for (const teamDoc of teamsSnapshot.docs) {
      const teamData = teamDoc.data()
      
      // Check if team already has loginCredentials
      if (!teamData.loginCredentials) {
        console.log(`🔧 Migrating team: ${teamData.name}`)
        
        // Generate credentials for this team
        const credentials = generateTeamCredentials(teamData.name)
        
        // Update the team document
        await updateDoc(doc(db, "teams", teamDoc.id), {
          loginCredentials: {
            email: credentials.email,
            password: credentials.password,
          }
        })
        
        console.log(`✅ Migrated team: ${teamData.name}`)
        console.log(`   Email: ${credentials.email}`)
        console.log(`   Password: ${credentials.password}`)
        
        migrated++
      } else {
        console.log(`⏭️  Team already has credentials: ${teamData.name}`)
      }
    }
    
    console.log(`🎉 Migration complete! Migrated ${migrated} teams`)
    
  } catch (error) {
    console.error('❌ Migration failed:', error)
    throw error
  }
}

/**
 * List all teams and their current structure for debugging
 */
export const debugTeams = async () => {
  try {
    console.log('🔍 Debugging teams...')
    
    const teamsSnapshot = await getDocs(collection(db, "teams"))
    
    if (teamsSnapshot.empty) {
      console.log('📭 No teams found')
      return
    }

    console.log(`📋 Found ${teamsSnapshot.size} teams:`)
    
    teamsSnapshot.docs.forEach((teamDoc, index) => {
      const teamData = teamDoc.data()
      console.log(`\n${index + 1}. ${teamData.name} (${teamDoc.id})`)
      console.log(`   Status: ${teamData.status}`)
      console.log(`   Members: ${teamData.members?.join(', ') || 'None'}`)
      console.log(`   Has loginCredentials: ${!!teamData.loginCredentials}`)
      
      if (teamData.loginCredentials) {
        console.log(`   Email: ${teamData.loginCredentials.email}`)
        console.log(`   Password: ${teamData.loginCredentials.password}`)
      }
    })
    
  } catch (error) {
    console.error('❌ Debug failed:', error)
  }
}