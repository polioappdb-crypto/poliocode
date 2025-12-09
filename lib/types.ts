// Centralized TypeScript interfaces for the Polio Campaign App

export interface User {
  uid: string
  name: string
  role: "supervisor" | "worker" | "citizen"
  email: string
  phone?: string
  age?: number
  address?: string
  createdAt?: any
  updatedAt?: any
}

export interface Team {
  id: string
  name: string
  members: string[]
  status: "active" | "inactive"
  housesAssigned: number
  housesCompleted: number
  createdAt: any
  updatedAt?: any
  loginCredentials?: {
    email: string
    password: string
  }
  // Campaign assignment tracking
  assignedCampaigns?: string[]
  currentCampaignId?: string
}

export interface Campaign {
  id: string
  name: string
  startDate: string
  endDate?: string
  duration: number
  totalHouses: number
  status: "scheduled" | "active" | "completed" | "cancelled"
  createdAt: any
  updatedAt?: any
  // Team assignments
  assignedTeams: string[]
  teamAllocations: {
    teamId: string
    teamName: string
    houseRanges: string[]
    allocatedHouses: number
  }[]
  // Restrictions
  canModifyTeams: boolean
}

export interface HouseAllocation {
  id: string
  teamId: string
  teamName: string
  campaignId: string
  campaignName: string
  houseRange: string
  houseNumbers: number[]
  area: string
  totalHouses: number
  completedHouses: number
  status: "assigned" | "in-progress" | "completed"
  createdAt: any
  updatedAt?: any
  // Validation
  isLocked: boolean // Cannot be reassigned once locked
}

export interface FamilyMember {
  id: string
  userId: string // Parent/Guardian ID
  name: string
  age: number // Must be 0-60 months for vaccination eligibility
  ageInMonths: number
  gender: "male" | "female"
  relationship: "child" | "son" | "daughter" | "other"
  vaccinationStatus: "pending" | "partial" | "complete"
  doses: VaccinationDose[]
  createdAt: any
  updatedAt?: any
}

export interface VaccinationDose {
  doseNumber: 1 | 2 | 3
  date: string
  location: string
  vaccinator: string
  teamId: string
  campaignId?: string
}

export interface VaccinationRecord {
  id: string
  citizenName: string
  age: number
  houseNumber: string
  parentId?: string // For family members
  doses: VaccinationDose[]
  status: "pending" | "partial" | "complete"
  teamId: string
  vaccinatorId: string
  campaignId?: string
  createdAt: any
  updatedAt?: any
}

export interface VaccinationRequest {
  id: string
  citizenId: string
  citizenName: string
  phone: string
  houseNumber: string
  address: string
  location?: {
    lat: number
    lng: number
    accuracy?: number
    // Enhanced metadata for teams/supervisors
    hasGPS?: boolean
    capturedAt?: string
    coordinateString?: string
    fallbackReason?: string
  }
  familyMembers: {
    name: string
    age: number
    ageInMonths: number
  }[]
  urgency: "normal" | "urgent" | "emergency"
  status: "pending" | "assigned" | "in-progress" | "completed" | "cancelled" | "visited"
  notes?: string
  // Auto-assignment based on house number
  assignedTeamId?: string
  assignedTeamName?: string
  assignedCampaignId?: string
  // Enhanced routing logic
  routedTo?: "team" | "supervisor"
  // Additional metadata for teams/supervisors
  locationMethod?: "GPS" | "Manual Address"
  hasAccurateCoordinates?: boolean
  createdAt: any
  updatedAt?: any
}

export interface HouseVisit {
  id: string
  houseNumber: string
  address: string
  teamId: string
  campaignId?: string
  residents: number
  status: "pending" | "visited" | "refused" | "no-residents" | "follow-up"
  visitTime?: string
  notes?: string
  vaccinationsGiven: number
  childrenVaccinated: {
    name: string
    age: number
    doseNumber: number
  }[]
  createdAt: any
  updatedAt?: any
}

export interface Statistics {
  totalTeams: number
  activeTeams: number
  totalCampaigns: number
  activeCampaigns: number
  totalHouses: number
  completedHouses: number
  totalVaccinations: number
  pendingRequests: number
  completionRate: number
  dailyMetrics: {
    housesVisited: number
    vaccinationsGiven: number
    teamsActive: number
  }
}

// Validation Rules
export const VALIDATION_RULES = {
  CHILD_MAX_AGE_MONTHS: 60, // 5 years = 60 months
  CHILD_MIN_AGE_MONTHS: 0,
  REQUIRED_DOSES: 3,
  DOSE_INTERVAL_DAYS: 28,
  TEAM_MAX_CAMPAIGNS: 1, // Team can only be assigned to one active campaign
  HOUSE_ASSIGNMENT_LOCKED: true, // Once assigned, houses cannot be reassigned
}

// Location types
export interface Location {
  lat: number
  lng: number
  accuracy?: number
  address?: string
}

export interface GPSOptions {
  enableHighAccuracy: boolean
  timeout: number
  maximumAge: number
}

// Campaign workflow types
export interface CampaignWorkflow {
  campaignId: string
  phase: "planning" | "execution" | "completion" | "analysis"
  teamsReady: boolean
  housesAllocated: boolean
  canStart: boolean
  restrictions: string[]
}

// Real-time sync types
export interface SyncEvent {
  type: "team_created" | "house_allocated" | "vaccination_recorded" | "request_created"
  data: any
  timestamp: any
  userId: string
}