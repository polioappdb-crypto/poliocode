"use client"

import { useState, useEffect, useMemo } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { 
  Home, 
  Search, 
  CheckCircle, 
  MapPin, 
  LogOut, 
  Users, 
  Calendar, 
  Activity, 
  Loader2, 
  Play, 
  Plus,
  Clock,
  Target,
  AlertTriangle,
  Phone
} from "lucide-react"
import { useAuth } from "@/components/auth-provider"
import { useRouter } from "next/navigation"
import { NotificationSystem } from "@/components/notification-system"
import { VaccinationRecords } from "@/components/vaccination-records"
import { 
  getHouseAllocations, 
  getVaccinationRecords, 
  getVaccinationRequests,
  createVaccinationRecord,
  updateHouseAllocation,
  updateVaccinationRequest,
  updateFamilyMember,
  getFamilyMembers
} from "@/lib/firebase-utils"
import { 
  useRealtimeHouseAllocations, 
  useRealtimeVaccinationRecords,
  useRealtimeVaccinationRequests 
} from "@/lib/realtime-hooks"
import { useToast } from "@/hooks/use-toast"
import type { HouseAllocation, VaccinationRecord, VaccinationRequest } from "@/lib/types"

export function WorkerDashboard() {
  const { user, logout } = useAuth()
  const router = useRouter()
  const { toast } = useToast()
  const [searchTerm, setSearchTerm] = useState("")
  const [loading, setLoading] = useState(true)
  const [teamSession, setTeamSession] = useState<any>(null)
  const [isWorking, setIsWorking] = useState(false)
  const [currentHouse, setCurrentHouse] = useState<string>("")
  
  // Child registration form
  const [childForm, setChildForm] = useState({
    name: "",
    age: "",
    houseNumber: "",
    doseNumber: "1",
  })
  const [isRegistering, setIsRegistering] = useState(false)

  const [stats, setStats] = useState({
    assignedHouses: 0,
    completedHouses: 0,
    pendingHouses: 0,
    vaccinationsGiven: 0,
    pendingRequests: 0,
  })

  // Get team ID for real-time subscriptions
  const teamId = teamSession?.id || user?.teamId

  // Real-time data subscriptions
  const { allocations: realtimeAllocations } = useRealtimeHouseAllocations(teamId)
  const { records: realtimeRecords } = useRealtimeVaccinationRecords({ teamId })
  const { requests: allRequests } = useRealtimeVaccinationRequests(teamId)
  
  // Memoized filtering to prevent infinite re-renders
  const realtimeRequests: VaccinationRequest[] = useMemo(() => {
    if (!allRequests.length || !realtimeAllocations.length) return []
    
    return allRequests.filter((request: VaccinationRequest) => {
      const houseNum = parseInt(request.houseNumber)
      if (isNaN(houseNum)) return false
      
      return realtimeAllocations.some((allocation: HouseAllocation) => {
        const [start, end] = allocation.houseRange.split('-').map(Number)
        return houseNum >= start && houseNum <= end
      })
    })
  }, [allRequests, realtimeAllocations])

  useEffect(() => {
    // Check for team session first
    const savedTeamSession = localStorage.getItem('teamSession')
    if (savedTeamSession) {
      const teamData = JSON.parse(savedTeamSession)
      setTeamSession(teamData)
      setLoading(false)
    } else if (user?.teamId) {
      // Fallback for regular user with teamId
      setLoading(false)
    } else {
      setLoading(false)
    }
  }, [user])

  // Update stats when real-time data changes
  useEffect(() => {
    if (teamId) {
      const assignedHouses = realtimeAllocations.reduce((sum, alloc) => sum + alloc.totalHouses, 0)
      const completedHouses = realtimeAllocations.reduce((sum, alloc) => sum + alloc.completedHouses, 0)
      const vaccinationsGiven = realtimeRecords.reduce((sum, record) => sum + (record.doses?.length || 0), 0)
      const pendingRequests = realtimeRequests.filter((req: VaccinationRequest) => req.status === 'pending').length

      setStats({
        assignedHouses,
        completedHouses,
        pendingHouses: assignedHouses - completedHouses,
        vaccinationsGiven,
        pendingRequests,
      })
    }
  }, [teamId, realtimeAllocations, realtimeRecords, realtimeRequests])

  const handleStartWork = async () => {
    if (!currentHouse.trim()) {
      toast({
        title: "House Number Required",
        description: "Please enter the house number you're visiting",
        variant: "destructive",
      })
      return
    }

    // Validate that house is in team's assignment
    const houseNum = parseInt(currentHouse)
    const assignedHouse = realtimeAllocations.find(allocation => {
      const [start, end] = allocation.houseRange.split('-').map(Number)
      return houseNum >= start && houseNum <= end
    })

    if (!assignedHouse) {
      toast({
        title: "House Not Assigned",
        description: "This house is not in your team's assigned range",
        variant: "destructive",
      })
      return
    }

    setIsWorking(true)
    toast({
      title: "Work Started",
      description: `Started vaccination work at house ${currentHouse}`,
    })
  }

  const handleStopWork = () => {
    setIsWorking(false)
    setCurrentHouse("")
    toast({
      title: "Work Stopped",
      description: "Vaccination work session ended",
    })
  }

  const handleRegisterChild = async () => {
    if (!childForm.name || !childForm.age || !childForm.houseNumber) {
      toast({
        title: "Missing Information",
        description: "Please fill in all required fields",
        variant: "destructive",
      })
      return
    }

    const age = parseInt(childForm.age)
    if (age < 0 || age > 60) {
      toast({
        title: "Age Validation Failed",
        description: "Child age must be between 0-60 months",
        variant: "destructive",
      })
      return
    }

    setIsRegistering(true)

    try {
      // Create vaccination record
      await createVaccinationRecord({
        citizenName: childForm.name,
        age: age,
        houseNumber: childForm.houseNumber,
        doses: [{
          doseNumber: parseInt(childForm.doseNumber),
          date: new Date().toISOString().split('T')[0],
          vaccinator: teamSession?.name || user?.name || "Team Worker",
          teamId: teamId,
          location: `House ${childForm.houseNumber}`,
        }],
        status: parseInt(childForm.doseNumber) >= 3 ? "complete" : "partial",
        teamId: teamId,
        vaccinatorId: user?.uid || teamSession?.id,
      })

      // Update house completion if needed
      const houseNum = parseInt(childForm.houseNumber)
      const allocation = realtimeAllocations.find(alloc => {
        const [start, end] = alloc.houseRange.split('-').map(Number)
        return houseNum >= start && houseNum <= end
      })

      if (allocation) {
        await updateHouseAllocation(allocation.id, {
          completedHouses: allocation.completedHouses + 1,
          status: "in-progress"
        })
      }

      setChildForm({
        name: "",
        age: "",
        houseNumber: "",
        doseNumber: "1",
      })

      toast({
        title: "Child Registered Successfully",
        description: `${childForm.name} has been vaccinated and recorded`,
      })
    } catch (error) {
      console.error("Error registering child:", error)
      toast({
        title: "Registration Failed",
        description: "Unable to register child vaccination",
        variant: "destructive",
      })
    } finally {
      setIsRegistering(false)
    }
  }

  const handleLogout = async () => {
    localStorage.removeItem('teamSession')
    await logout()
    router.push("/")
  }

  const filteredAssignments = realtimeAllocations.filter(
    (assignment) =>
      assignment.houseRange.includes(searchTerm) || 
      assignment.area.toLowerCase().includes(searchTerm.toLowerCase())
  )

  if (loading) {
    return (
      <div className="bg-polio-subtle min-h-screen">
        <div className="min-h-screen flex items-center justify-center">
          <div className="glass-effect p-8 rounded-2xl">
            <Loader2 className="h-8 w-8 animate-spin mx-auto text-green-600" />
            <p className="text-gray-700 mt-4 text-center">Loading assignments...</p>
          </div>
        </div>
      </div>
    )
  }

  if (!teamSession && !user?.teamId) {
    return (
      <div className="bg-polio-subtle min-h-screen">
        <div className="min-h-screen flex items-center justify-center">
          <Card className="w-full max-w-md mx-4 floating-card">
            <CardContent className="text-center py-8">
              <Users className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium mb-2">Team Access Required</h3>
              <p className="text-muted-foreground mb-4">
                Please log in using your team credentials to access the worker dashboard.
              </p>
              <Button onClick={handleLogout} className="polio-glow">
                <LogOut className="h-4 w-4 mr-2" />
                Go to Login
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-polio-subtle min-h-screen">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-white/10 backdrop-blur-md border-b border-white/20 shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16 sm:h-18">
            <div className="flex items-center space-x-3 sm:space-x-4 min-w-0 flex-1">
              <div className="bg-green-600/20 p-3 rounded-xl backdrop-blur-sm border border-green-500/20">
                <Users className="h-6 w-6 sm:h-7 sm:w-7 text-green-600" />
              </div>
              <div className="min-w-0 flex-1">
                <h1 className="text-lg sm:text-xl lg:text-2xl font-semibold text-gray-900 truncate">Worker Dashboard</h1>
                <p className="text-sm sm:text-base text-gray-600 truncate">
                  Team: {teamSession?.name || user?.teamId}
                  {isWorking && <span className="ml-2 text-green-600">• Working at House {currentHouse}</span>}
                </p>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <NotificationSystem />
              <Button variant="outline" onClick={handleLogout} size="sm" className="glass-effect border-white/30 px-3 sm:px-4 py-2 shrink-0">
                <LogOut className="h-4 w-4 mr-0 sm:mr-2" />
                <span className="hidden sm:inline font-medium">Logout</span>
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-8">
        <Tabs defaultValue="work" className="space-y-4 sm:space-y-6">
          <div className="sticky top-16 sm:top-18 z-40 bg-polio-subtle/95 backdrop-blur-sm pb-4">
            <TabsList className="grid w-full grid-cols-4 h-auto p-1 glass-effect">
              <TabsTrigger value="work" className="text-xs sm:text-sm py-2 px-1 sm:px-3">
                Start Work
              </TabsTrigger>
              <TabsTrigger value="houses" className="text-xs sm:text-sm py-2 px-1 sm:px-3">
                Houses
              </TabsTrigger>
              <TabsTrigger value="records" className="text-xs sm:text-sm py-2 px-1 sm:px-3">
                Records
              </TabsTrigger>
              <TabsTrigger value="requests" className="text-xs sm:text-sm py-2 px-1 sm:px-3">
                Requests
              </TabsTrigger>
            </TabsList>
          </div>

          {/* Start Work Tab */}
          <TabsContent value="work" className="space-y-4 sm:space-y-6 dashboard-content">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold">Start Vaccination Work</h2>
              <p className="text-sm sm:text-base text-muted-foreground">Begin house visits and register child vaccinations</p>
            </div>

            {/* Work Status and Controls */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Play className="h-5 w-5 mr-2" />
                    Work Session Control
                  </CardTitle>
                  <CardDescription>Start or stop your vaccination work session</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {!isWorking ? (
                    <div className="space-y-3">
                      <div className="space-y-2">
                        <Label htmlFor="houseNumber">House Number to Visit</Label>
                        <Input
                          id="houseNumber"
                          type="number"
                          placeholder="Enter house number"
                          value={currentHouse}
                          onChange={(e) => setCurrentHouse(e.target.value)}
                        />
                      </div>
                      <Button onClick={handleStartWork} className="w-full polio-glow">
                        <Play className="h-4 w-4 mr-2" />
                        Start Work Session
                      </Button>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <Alert>
                        <Target className="h-4 w-4" />
                        <AlertDescription>
                          <strong>Work Session Active</strong><br />
                          Currently working at House {currentHouse}. Register children below or stop the session.
                        </AlertDescription>
                      </Alert>
                      <Button onClick={handleStopWork} variant="outline" className="w-full">
                        <Clock className="h-4 w-4 mr-2" />
                        Stop Work Session
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Quick Stats */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Activity className="h-5 w-5 mr-2" />
                    Today's Progress
                  </CardTitle>
                  <CardDescription>Your vaccination work statistics</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="text-center">
                      <div className="text-2xl font-bold text-green-600">{stats.vaccinationsGiven}</div>
                      <p className="text-sm text-muted-foreground">Vaccinations Given</p>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-blue-600">{stats.completedHouses}</div>
                      <p className="text-sm text-muted-foreground">Houses Completed</p>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-orange-600">{stats.pendingHouses}</div>
                      <p className="text-sm text-muted-foreground">Houses Remaining</p>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-purple-600">{stats.pendingRequests}</div>
                      <p className="text-sm text-muted-foreground">Citizen Requests</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Child Registration Form */}
            {isWorking && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Plus className="h-5 w-5 mr-2" />
                    Register Child Vaccination
                  </CardTitle>
                  <CardDescription>Record vaccination for children at the current house</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="childName">Child's Name *</Label>
                      <Input
                        id="childName"
                        placeholder="Enter child's full name"
                        value={childForm.name}
                        onChange={(e) => setChildForm({ ...childForm, name: e.target.value })}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="childAge">Age (Months) *</Label>
                      <Input
                        id="childAge"
                        type="number"
                        min="0"
                        max="60"
                        placeholder="0-60 months"
                        value={childForm.age}
                        onChange={(e) => setChildForm({ ...childForm, age: e.target.value })}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="childHouse">House Number *</Label>
                      <Input
                        id="childHouse"
                        type="number"
                        placeholder="House number"
                        value={childForm.houseNumber}
                        onChange={(e) => setChildForm({ ...childForm, houseNumber: e.target.value })}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="doseNumber">Dose Number *</Label>
                      <select
                        id="doseNumber"
                        className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background"
                        value={childForm.doseNumber}
                        onChange={(e) => setChildForm({ ...childForm, doseNumber: e.target.value })}
                      >
                        <option value="1">Dose 1</option>
                        <option value="2">Dose 2</option>
                        <option value="3">Dose 3</option>
                      </select>
                    </div>
                  </div>

                  <Alert>
                    <AlertTriangle className="h-4 w-4" />
                    <AlertDescription>
                      <strong>Age Validation:</strong> Only children aged 0-60 months are eligible for polio vaccination.
                      Ensure accurate age entry for proper tracking.
                    </AlertDescription>
                  </Alert>

                  <Button 
                    onClick={handleRegisterChild} 
                    className="w-full polio-glow" 
                    disabled={isRegistering}
                  >
                    {isRegistering && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Register Vaccination
                  </Button>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* Houses Tab */}
          <TabsContent value="houses" className="space-y-4 sm:space-y-6 dashboard-content">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold">House Assignments</h2>
              <p className="text-sm sm:text-base text-muted-foreground">Your assigned areas and vaccination progress</p>
            </div>

            {/* Key Metrics */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-xs sm:text-sm font-medium">Assigned</CardTitle>
                  <Home className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-lg sm:text-2xl font-bold">{stats.assignedHouses}</div>
                  <p className="text-xs text-muted-foreground">Total houses</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-xs sm:text-sm font-medium">Completed</CardTitle>
                  <CheckCircle className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-lg sm:text-2xl font-bold text-green-600">{stats.completedHouses}</div>
                  <p className="text-xs text-muted-foreground">Houses visited</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-xs sm:text-sm font-medium">Pending</CardTitle>
                  <Clock className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-lg sm:text-2xl font-bold text-orange-600">{stats.pendingHouses}</div>
                  <p className="text-xs text-muted-foreground">Remaining work</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-xs sm:text-sm font-medium">Vaccinations</CardTitle>
                  <Activity className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-lg sm:text-2xl font-bold text-purple-600">{stats.vaccinationsGiven}</div>
                  <p className="text-xs text-muted-foreground">Doses given</p>
                </CardContent>
              </Card>
            </div>

            {/* Search and Assignment Overview */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Search className="h-5 w-5 mr-2" />
                    Search Assignments
                  </CardTitle>
                  <CardDescription>Find house ranges by number or area</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center space-x-2">
                    <Search className="h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Search by house range or area..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="flex-1"
                    />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Target className="h-5 w-5 mr-2" />
                    Work Progress
                  </CardTitle>
                  <CardDescription>Overall completion status</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span>Progress</span>
                      <span>{stats.assignedHouses > 0 ? Math.round((stats.completedHouses / stats.assignedHouses) * 100) : 0}%</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div 
                        className="bg-green-600 h-2 rounded-full transition-all duration-300"
                        style={{ width: `${stats.assignedHouses > 0 ? (stats.completedHouses / stats.assignedHouses) * 100 : 0}%` }}
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Assignment List */}
            <div className="grid gap-4">
              {filteredAssignments.map((assignment) => (
                <Card key={assignment.id}>
                  <CardContent className="p-4">
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                      <div className="flex items-center space-x-4">
                        <div className="flex items-center justify-center w-12 h-12 bg-blue-100 rounded-lg">
                          <Home className="h-6 w-6 text-blue-600" />
                        </div>
                        <div>
                          <h3 className="font-semibold">Houses {assignment.houseRange}</h3>
                          <p className="text-sm text-muted-foreground">{assignment.area}</p>
                          <p className="text-sm text-muted-foreground">
                            {assignment.completedHouses} of {assignment.totalHouses} completed
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2 w-full sm:w-auto">
                        <Badge
                          variant={
                            assignment.status === "completed"
                              ? "default"
                              : assignment.status === "in-progress"
                                ? "secondary"
                                : "outline"
                          }
                        >
                          {assignment.status}
                        </Badge>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}

              {filteredAssignments.length === 0 && (
                <Card>
                  <CardContent className="text-center py-8">
                    <Home className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                    <h3 className="text-lg font-medium mb-2">No Assignments Found</h3>
                    <p className="text-muted-foreground">
                      {searchTerm ? "No assignments match your search" : "No house assignments available"}
                    </p>
                  </CardContent>
                </Card>
              )}
            </div>
          </TabsContent>

          <TabsContent value="records">
            <div className="dashboard-content">
              <VaccinationRecords />
            </div>
          </TabsContent>

          <TabsContent value="requests" className="space-y-4 sm:space-y-6 dashboard-content">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold">Citizen Vaccination Requests</h2>
              <p className="text-sm sm:text-base text-muted-foreground">
                Citizens in your assigned houses who have requested home vaccination visits
              </p>
            </div>

            {/* Requests Statistics */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-xs sm:text-sm font-medium">Total Requests</CardTitle>
                  <Users className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-lg sm:text-2xl font-bold">{realtimeRequests.length}</div>
                  <p className="text-xs text-muted-foreground">Assigned to team</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-xs sm:text-sm font-medium">Pending</CardTitle>
                  <Clock className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-lg sm:text-2xl font-bold text-orange-600">
                    {realtimeRequests.filter((r: VaccinationRequest) => r.status === 'pending').length}
                  </div>
                  <p className="text-xs text-muted-foreground">Need attention</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-xs sm:text-sm font-medium">In Progress</CardTitle>
                  <Play className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-lg sm:text-2xl font-bold text-blue-600">
                    {realtimeRequests.filter((r: VaccinationRequest) => r.status === 'in-progress').length}
                  </div>
                  <p className="text-xs text-muted-foreground">Being handled</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-xs sm:text-sm font-medium">Completed</CardTitle>
                  <CheckCircle className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-lg sm:text-2xl font-bold text-green-600">
                    {realtimeRequests.filter((r: VaccinationRequest) => r.status === 'completed' || r.status === 'visited').length}
                  </div>
                  <p className="text-xs text-muted-foreground">Successfully handled</p>
                </CardContent>
              </Card>
            </div>

            {/* Requests List */}
            {realtimeRequests.length > 0 ? (
              <div className="grid gap-4">
                {realtimeRequests.map((request: VaccinationRequest) => (
                  <Card key={request.id} className="hover:shadow-md transition-shadow">
                    <CardContent className="p-4">
                      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
                        <div className="flex items-start space-x-4 flex-1">
                          <div className="flex items-center justify-center w-12 h-12 bg-green-100 rounded-lg">
                            <Users className="h-6 w-6 text-green-600" />
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center space-x-2 mb-2">
                              <h3 className="font-semibold">{request.citizenName}</h3>
                              <Badge variant={
                                request.urgency === 'emergency' ? 'destructive' : 
                                request.urgency === 'urgent' ? 'secondary' : 'outline'
                              }>
                                {request.urgency}
                              </Badge>
                              <Badge variant={
                                request.status === 'completed' ? 'default' :
                                request.status === 'in-progress' ? 'secondary' : 'outline'
                              }>
                                {request.status}
                              </Badge>
                            </div>
                            
                            <div className="space-y-1 text-sm text-muted-foreground">
                              <div className="flex items-center space-x-2">
                                <Home className="h-4 w-4" />
                                <span>House {request.houseNumber} - {request.address}</span>
                              </div>
                              <div className="flex items-center space-x-2">
                                <Phone className="h-4 w-4" />
                                <span>{request.phone}</span>
                              </div>
                              <div className="flex items-center space-x-2">
                                <Users className="h-4 w-4" />
                                <span>{request.familyMembers?.length || 0} family members need vaccination</span>
                              </div>
                              {request.notes && (
                                <div className="flex items-start space-x-2">
                                  <AlertTriangle className="h-4 w-4 mt-0.5" />
                                  <span>{request.notes}</span>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                        
                        <div className="flex items-center space-x-2 w-full lg:w-auto">
                          {request.status === 'pending' && (
                            <Button
                              size="sm"
                              onClick={async () => {
                                try {
                                  // Update request status
                                  await updateVaccinationRequest(request.id, {
                                    status: 'visited'
                                  })
                                  
                                  // Update family members vaccination status to 'complete'
                                  if (request.familyMembers && request.familyMembers.length > 0) {
                                    // Get family members from the database
                                    const familyMembers = await getFamilyMembers(request.citizenId)
                                    
                                    // Update each family member's vaccination status
                                    for (const familyMember of familyMembers) {
                                      const requestMember = request.familyMembers.find(
                                        (reqMember: any) => reqMember.name === (familyMember as any).name
                                      )
                                      
                                      if (requestMember) {
                                        await updateFamilyMember((familyMember as any).id, {
                                          vaccinationStatus: 'complete'
                                        })
                                      }
                                    }
                                  }
                                  
                                  toast({
                                    title: "Request Updated",
                                    description: "Request marked as visited and family vaccination status updated",
                                  })
                                } catch (error) {
                                  console.error("Error updating request:", error)
                                  toast({
                                    title: "Update Failed",
                                    description: "Failed to update request status",
                                    variant: "destructive",
                                  })
                                }
                              }}
                              className="flex-1 lg:flex-none"
                            >
                              <CheckCircle className="h-4 w-4 mr-2" />
                              Mark as Visited
                            </Button>
                          )}
                          {request.status === 'in-progress' && (
                            <Button
                              size="sm"
                              variant="outline"
                              className="flex-1 lg:flex-none"
                            >
                              <Clock className="h-4 w-4 mr-2" />
                              In Progress
                            </Button>
                          )}
                          {request.status === 'completed' && (
                            <Button
                              size="sm"
                              variant="outline"
                              disabled
                              className="flex-1 lg:flex-none"
                            >
                              <CheckCircle className="h-4 w-4 mr-2" />
                              Completed
                            </Button>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <Card>
                <CardContent className="text-center py-12">
                  <div className="mx-auto w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                    <Users className="h-12 w-12 text-gray-400" />
                  </div>
                  <h3 className="text-lg font-medium mb-2">No Vaccination Requests</h3>
                  <p className="text-muted-foreground mb-4">
                    There are no citizen vaccination requests for houses assigned to your team at this time.
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Citizens in your assigned houses can request home vaccination visits through the citizen portal.
                  </p>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}