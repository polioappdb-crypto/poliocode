// Real-time synchronization hooks for Polio Campaign App

import { useState, useEffect, useCallback } from "react"
import { onSnapshot, collection, query, where, orderBy } from "firebase/firestore"
import { db } from "./firebase"
import type { 
  Team, 
  Campaign, 
  HouseAllocation, 
  VaccinationRecord, 
  VaccinationRequest,
  FamilyMember 
} from "./types"

// Custom hook for real-time team data
export const useRealtimeTeams = () => {
  const [teams, setTeams] = useState<Team[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const unsubscribe = onSnapshot(
      collection(db, "teams"),
      (snapshot) => {
        const teamsData = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        })) as Team[]
        
        setTeams(teamsData)
        setLoading(false)
        setError(null)
      },
      (err) => {
        console.error("Error in teams subscription:", err)
        setError(err.message)
        setLoading(false)
      }
    )

    return () => unsubscribe()
  }, [])

  return { teams, loading, error }
}

// Custom hook for real-time campaign data
export const useRealtimeCampaigns = () => {
  const [campaigns, setCampaigns] = useState<Campaign[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const unsubscribe = onSnapshot(
      query(collection(db, "campaigns"), orderBy("createdAt", "desc")),
      (snapshot) => {
        const campaignsData = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        })) as Campaign[]
        
        setCampaigns(campaignsData)
        setLoading(false)
        setError(null)
      },
      (err) => {
        console.error("Error in campaigns subscription:", err)
        setError(err.message)
        setLoading(false)
      }
    )

    return () => unsubscribe()
  }, [])

  return { campaigns, loading, error }
}

// Custom hook for real-time house allocations
export const useRealtimeHouseAllocations = (teamId?: string) => {
  const [allocations, setAllocations] = useState<HouseAllocation[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let q = collection(db, "house_allocations")
    
    if (teamId) {
      q = query(collection(db, "house_allocations"), where("teamId", "==", teamId))
    }

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const allocationsData = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        })) as HouseAllocation[]
        
        setAllocations(allocationsData)
        setLoading(false)
        setError(null)
      },
      (err) => {
        console.error("Error in allocations subscription:", err)
        setError(err.message)
        setLoading(false)
      }
    )

    return () => unsubscribe()
  }, [teamId])

  return { allocations, loading, error }
}

// Custom hook for real-time vaccination records
export const useRealtimeVaccinationRecords = (filters?: { teamId?: string; userId?: string }) => {
  const [records, setRecords] = useState<VaccinationRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let q = collection(db, "vaccination_records")
    
    if (filters?.teamId) {
      q = query(collection(db, "vaccination_records"), where("teamId", "==", filters.teamId))
    } else if (filters?.userId) {
      q = query(collection(db, "vaccination_records"), where("userId", "==", filters.userId))
    }

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const recordsData = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        })) as VaccinationRecord[]
        
        setRecords(recordsData)
        setLoading(false)
        setError(null)
      },
      (err) => {
        console.error("Error in vaccination records subscription:", err)
        setError(err.message)
        setLoading(false)
      }
    )

    return () => unsubscribe()
  }, [filters?.teamId, filters?.userId])

  return { records, loading, error }
}

// Custom hook for real-time vaccination requests (supervisor view - unassigned)
export const useRealtimeSupervisorRequests = () => {
  const [requests, setRequests] = useState<VaccinationRequest[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    // Get all requests and filter locally to avoid Firebase index requirements
    const q = query(
      collection(db, "vaccination_requests"),
      orderBy("createdAt", "desc")
    )

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const allRequestsData = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        })) as VaccinationRequest[]
        
        // Filter for supervisor requests locally
        const supervisorRequests = allRequestsData.filter(request => 
          request.routedTo === "supervisor" || !request.assignedTeamId
        )
        
        setRequests(supervisorRequests)
        setLoading(false)
        setError(null)
      },
      (err) => {
        console.error("Error in supervisor requests subscription:", err)
        setError(err.message)
        setLoading(false)
      }
    )

    return () => unsubscribe()
  }, [])

  return { requests, loading, error }
}

// Custom hook for real-time vaccination requests (all requests or team-specific)
export const useRealtimeVaccinationRequests = (teamId?: string) => {
  const [requests, setRequests] = useState<VaccinationRequest[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    // Get all requests and filter locally to avoid Firebase index requirements
    const q = query(
      collection(db, "vaccination_requests"),
      orderBy("createdAt", "desc")
    )

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const allRequestsData = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        })) as VaccinationRequest[]
        
        // Filter locally based on teamId if provided
        let filteredRequests = allRequestsData
        if (teamId) {
          filteredRequests = allRequestsData.filter(request => 
            request.assignedTeamId === teamId
          )
        }
        
        setRequests(filteredRequests)
        setLoading(false)
        setError(null)
      },
      (err) => {
        console.error("Error in vaccination requests subscription:", err)
        setError(err.message)
        setLoading(false)
      }
    )

    return () => unsubscribe()
  }, [teamId])

  return { requests, loading, error }
}

// Custom hook for real-time family members
export const useRealtimeFamilyMembers = (userId: string) => {
  const [familyMembers, setFamilyMembers] = useState<FamilyMember[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!userId) {
      setFamilyMembers([])
      setLoading(false)
      return
    }

    const unsubscribe = onSnapshot(
      query(collection(db, "family_members"), where("userId", "==", userId)),
      (snapshot) => {
        const membersData = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        })) as FamilyMember[]
        
        setFamilyMembers(membersData)
        setLoading(false)
        setError(null)
      },
      (err) => {
        console.error("Error in family members subscription:", err)
        setError(err.message)
        setLoading(false)
      }
    )

    return () => unsubscribe()
  }, [userId])

  return { familyMembers, loading, error }
}

// Custom hook for real-time dashboard statistics
export const useRealtimeDashboardStats = () => {
  const { teams } = useRealtimeTeams()
  const { campaigns } = useRealtimeCampaigns()
  const { allocations } = useRealtimeHouseAllocations()
  const { records } = useRealtimeVaccinationRecords()
  const { requests } = useRealtimeVaccinationRequests()

  const stats = {
    // Team statistics
    totalTeams: teams.length,
    activeTeams: teams.filter(team => team.status === "active").length,
    
    // Campaign statistics
    totalCampaigns: campaigns.length,
    activeCampaigns: campaigns.filter(campaign => campaign.status === "active").length,
    scheduledCampaigns: campaigns.filter(campaign => campaign.status === "scheduled").length,
    
    // House statistics
    totalHouses: allocations.reduce((sum, alloc) => sum + alloc.totalHouses, 0),
    completedHouses: allocations.reduce((sum, alloc) => sum + alloc.completedHouses, 0),
    
    // Vaccination statistics
    totalVaccinations: records.reduce((sum, record) => sum + (record.doses?.length || 0), 0),
    completedVaccinations: records.filter(record => record.status === "complete").length,
    
    // Request statistics
    pendingRequests: requests.filter(request => request.status === "pending").length,
    totalRequests: requests.length,
    
    // Calculated metrics
    get completionRate() {
      return this.totalHouses > 0 ? Math.round((this.completedHouses / this.totalHouses) * 100) : 0
    },
    
    get vaccinationRate() {
      const totalPeople = this.totalVaccinations
      const completedPeople = this.completedVaccinations
      return totalPeople > 0 ? Math.round((completedPeople / totalPeople) * 100) : 0
    }
  }

  return stats
}

// Event-based synchronization for cross-component updates
export const useSyncEvent = () => {
  const syncData = useCallback((eventType: string, data: any) => {
    // Dispatch custom event for cross-component synchronization
    const event = new CustomEvent("dataSync", {
      detail: { eventType, data, timestamp: new Date() }
    })
    window.dispatchEvent(event)
  }, [])

  const subscribeSyncEvent = useCallback((callback: (event: CustomEvent) => void) => {
    window.addEventListener("dataSync", callback)
    return () => window.removeEventListener("dataSync", callback)
  }, [])

  return { syncData, subscribeSyncEvent }
}

// Auto-refresh hook for components that need periodic updates
export const useAutoRefresh = (intervalMs: number = 30000) => {
  const [refreshTrigger, setRefreshTrigger] = useState(0)

  useEffect(() => {
    const interval = setInterval(() => {
      setRefreshTrigger(prev => prev + 1)
    }, intervalMs)

    return () => clearInterval(interval)
  }, [intervalMs])

  const manualRefresh = useCallback(() => {
    setRefreshTrigger(prev => prev + 1)
  }, [])

  return { refreshTrigger, manualRefresh }
}