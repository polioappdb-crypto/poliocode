"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Users, Home, BarChart3, Plus, LogOut, Shield, MapPin, Activity, Loader2, Eye } from "lucide-react"
import { useAuth } from "@/components/auth-provider"
import { useRouter } from "next/navigation"
import { TeamManagement } from "@/components/team-management"
import { HouseAllocation } from "@/components/house-allocation"
import { CampaignScheduling } from "@/components/campaign-scheduling"
import { StatisticsDashboard } from "@/components/statistics-dashboard"
import { SupervisorTracker } from "@/components/supervisor-tracker"
import { NotificationSystem } from "@/components/notification-system"
import { getTeams, getHouseAllocations, getVaccinationRecords, getCampaigns } from "@/lib/firebase-utils"
import { useRealtimeDashboardStats, useRealtimeVaccinationRequests } from "@/lib/realtime-hooks"

export function SupervisorDashboard() {
  const { user, logout } = useAuth()
  const router = useRouter()
  const [activeTab, setActiveTab] = useState("overview")
  const [loading, setLoading] = useState(true)
  
  // Use real-time dashboard statistics
  const realtimeStats = useRealtimeDashboardStats()
  
  // Legacy stats state for initial loading compatibility
  const [legacyStats, setLegacyStats] = useState({
    totalTeams: 0,
    activeTeams: 0,
    totalHouses: 0,
    completedHouses: 0,
    totalVaccinations: 0,
    activeCampaigns: 0,
  })
  
  // Use real-time stats if available, fallback to legacy stats during initial load
  const stats = realtimeStats.totalTeams > 0 ? realtimeStats : legacyStats

  useEffect(() => {
    loadDashboardData()
  }, [])

  const loadDashboardData = async () => {
    try {
      const [teams, allocations, vaccinations, campaigns] = await Promise.all([
        getTeams(),
        getHouseAllocations(),
        getVaccinationRecords(),
        getCampaigns(),
      ])

      const activeTeams = teams.filter((team: any) => team.status === "active")
      const totalHouses = allocations.reduce((sum: number, alloc: any) => sum + (alloc.totalHouses || 0), 0)
      const completedHouses = allocations.reduce((sum: number, alloc: any) => sum + (alloc.completedHouses || 0), 0)
      const totalVaccinations = vaccinations.reduce((sum: number, record: any) => sum + (record.doses?.length || 0), 0)
      const activeCampaigns = campaigns.filter((campaign: any) => campaign.status === "active").length

      // Set legacy stats for initial load compatibility
      setLegacyStats({
        totalTeams: teams.length,
        activeTeams: activeTeams.length,
        totalHouses,
        completedHouses,
        totalVaccinations,
        activeCampaigns,
      })

      setLoading(false)
    } catch (error) {
      console.error("Error loading dashboard data:", error)
      setLoading(false)
    }
  }

  const handleLogout = () => {
    logout()
    router.push("/")
  }

  if (loading) {
    return (
      <div className="bg-polio-dashboard">
        <div className="min-h-screen flex items-center justify-center">
          <div className="glass-effect p-8 rounded-2xl">
            <Loader2 className="h-8 w-8 animate-spin mx-auto text-blue-600" />
            <p className="text-gray-700 mt-4 text-center">Loading dashboard...</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-polio-dashboard">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-white/10 backdrop-blur-md border-b border-white/20 shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16 sm:h-18">
            <div className="flex items-center space-x-3 sm:space-x-4 min-w-0 flex-1">
              <div className="bg-blue-600/20 p-3 rounded-xl backdrop-blur-sm border border-blue-500/20">
                <Shield className="h-6 w-6 sm:h-7 sm:w-7 text-blue-600" />
              </div>
              <div className="min-w-0 flex-1">
                <h1 className="text-lg sm:text-xl lg:text-2xl font-semibold text-gray-900 truncate">Supervisor Dashboard</h1>
                <p className="text-sm sm:text-base text-gray-600 truncate">Welcome, {user?.name}</p>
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
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4 sm:space-y-6">
          <div className="sticky top-16 sm:top-18 z-40 bg-polio-dashboard/95 backdrop-blur-sm pb-4">
            <TabsList className="grid w-full grid-cols-6 h-auto p-1 glass-effect">
              <TabsTrigger value="overview" className="text-xs sm:text-sm py-2 px-1 sm:px-3">
                <span className="hidden sm:inline">Overview</span>
                <span className="sm:hidden">Home</span>
              </TabsTrigger>
              <TabsTrigger value="teams" className="text-xs sm:text-sm py-2 px-1 sm:px-3">
                Teams
              </TabsTrigger>
              <TabsTrigger value="houses" className="text-xs sm:text-sm py-2 px-1 sm:px-3">
                Houses
              </TabsTrigger>
              <TabsTrigger value="campaigns" className="text-xs sm:text-sm py-2 px-1 sm:px-3">
                <span className="hidden sm:inline">Campaigns</span>
                <span className="sm:hidden">Camp</span>
              </TabsTrigger>
              <TabsTrigger value="tracker" className="text-xs sm:text-sm py-2 px-1 sm:px-3">
                Requests
              </TabsTrigger>
              <TabsTrigger value="statistics" className="text-xs sm:text-sm py-2 px-1 sm:px-3">
                <span className="hidden sm:inline">Statistics</span>
                <span className="sm:hidden">Stats</span>
              </TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="overview" className="space-y-4 sm:space-y-6 dashboard-content">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold">Supervisor Overview</h2>
              <p className="text-sm sm:text-base text-muted-foreground">Real-time campaign management and coordination center</p>
            </div>

            {/* Essential Overview Metrics */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-xs sm:text-sm font-medium">Campaign Status</CardTitle>
                  <Shield className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-lg sm:text-2xl font-bold text-green-600">
                    {stats.activeCampaigns > 0 ? "Active" : "Inactive"}
                  </div>
                  <p className="text-xs text-muted-foreground">{stats.activeCampaigns} campaigns running</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-xs sm:text-sm font-medium">Teams Deployed</CardTitle>
                  <Users className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-lg sm:text-2xl font-bold text-blue-600">{stats.activeTeams}</div>
                  <p className="text-xs text-muted-foreground">of {stats.totalTeams} total teams</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-xs sm:text-sm font-medium">Overall Progress</CardTitle>
                  <Activity className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-lg sm:text-2xl font-bold text-purple-600">
                    {stats.totalHouses > 0 ? Math.round((stats.completedHouses / stats.totalHouses) * 100) : 0}%
                  </div>
                  <p className="text-xs text-muted-foreground">Campaign completion</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-xs sm:text-sm font-medium">System Health</CardTitle>
                  <BarChart3 className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-lg sm:text-2xl font-bold text-green-600">Operational</div>
                  <p className="text-xs text-muted-foreground">All systems running</p>
                </CardContent>
              </Card>
            </div>

            {/* Quick Navigation */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Plus className="h-5 w-5 mr-2" />
                    Quick Actions
                  </CardTitle>
                  <CardDescription>Navigate to key management areas</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 gap-3">
                    <Button onClick={() => setActiveTab("teams")} className="h-12 justify-start polio-glow">
                      <Users className="h-4 w-4 mr-3" />
                      <span className="font-medium">Manage Teams</span>
                    </Button>
                    <Button onClick={() => setActiveTab("houses")} variant="outline" className="h-12 justify-start">
                      <Home className="h-4 w-4 mr-3" />
                      <span className="font-medium">House Allocation</span>
                    </Button>
                    <Button onClick={() => setActiveTab("campaigns")} variant="outline" className="h-12 justify-start">
                      <MapPin className="h-4 w-4 mr-3" />
                      <span className="font-medium">Campaign Planning</span>
                    </Button>
                    <Button onClick={() => setActiveTab("statistics")} variant="outline" className="h-12 justify-start">
                      <BarChart3 className="h-4 w-4 mr-3" />
                      <span className="font-medium">View Analytics</span>
                    </Button>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center text-green-600">
                    <Shield className="h-5 w-5 mr-2" />
                    Campaign Operations
                  </CardTitle>
                  <CardDescription>Current operational status</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-sm">Active Campaigns</span>
                      <Badge variant={stats.activeCampaigns > 0 ? "default" : "secondary"}>
                        {stats.activeCampaigns > 0 ? `${stats.activeCampaigns} Running` : "None Active"}
                      </Badge>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm">Teams Working</span>
                      <span className="text-sm font-medium">{stats.activeTeams} teams</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm">Houses Covered</span>
                      <span className="text-sm font-medium">{stats.completedHouses} houses</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm">Total Vaccinations</span>
                      <span className="text-sm font-medium">{stats.totalVaccinations} doses</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* System Summary */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center text-blue-600">
                  <Activity className="h-5 w-5 mr-2" />
                  Supervisor Command Center
                </CardTitle>
                <CardDescription>Centralized control and monitoring</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-blue-600">{stats.totalTeams}</div>
                    <p className="text-sm text-muted-foreground">Total Teams</p>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-green-600">{stats.totalHouses}</div>
                    <p className="text-sm text-muted-foreground">Total Houses</p>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-purple-600">{stats.totalVaccinations}</div>
                    <p className="text-sm text-muted-foreground">Vaccinations</p>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-orange-600">
                      {stats.totalHouses > 0 ? Math.round((stats.completedHouses / stats.totalHouses) * 100) : 0}%
                    </div>
                    <p className="text-sm text-muted-foreground">Completion</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="teams">
            <div className="dashboard-content">
              <TeamManagement />
            </div>
          </TabsContent>

          <TabsContent value="houses">
            <div className="dashboard-content">
              <HouseAllocation />
            </div>
          </TabsContent>

          <TabsContent value="campaigns">
            <div className="dashboard-content">
              <CampaignScheduling />
            </div>
          </TabsContent>

          <TabsContent value="tracker" className="space-y-4 sm:space-y-6 dashboard-content">
            <SupervisorTracker />
          </TabsContent>

          <TabsContent value="statistics">
            <div className="dashboard-content">
              <StatisticsDashboard />
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}
