"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import { BarChart3, Users, Home, Activity, TrendingUp, Calendar, MapPin, Shield, Loader2 } from "lucide-react"
import { getTeams, getHouseAllocations, getVaccinationRecords } from "@/lib/firebase-utils"
import { useRealtimeDashboardStats, useRealtimeTeams, useRealtimeHouseAllocations } from "@/lib/realtime-hooks"

export function StatisticsDashboard() {
  const [loading, setLoading] = useState(true)
  
  // Use real-time dashboard statistics
  const realtimeStats = useRealtimeDashboardStats()
  const { teams } = useRealtimeTeams()
  const { allocations } = useRealtimeHouseAllocations()
  
  // Legacy stats for initial loading compatibility
  const [legacyStats, setLegacyStats] = useState({
    totalTeams: 0,
    activeTeams: 0,
    totalHouses: 0,
    completedHouses: 0,
    totalVaccinations: 0,
    vaccinationRate: 0,
    topPerformingTeams: [] as Array<{name: string, completionRate: number, completed: number, total: number}>,
    recentActivity: [],
  })
  
  // Calculate top performing teams from real-time data
  const topPerformingTeams = teams.length > 0 ? teams
    .map((team: any) => {
      const teamAllocations = allocations.filter((alloc: any) => alloc.teamId === team.id)
      const teamHouses = teamAllocations.reduce((sum: number, alloc: any) => sum + (alloc.totalHouses || 0), 0)
      const teamCompleted = teamAllocations.reduce((sum: number, alloc: any) => sum + (alloc.completedHouses || 0), 0)
      const completionRate = teamHouses > 0 ? (teamCompleted / teamHouses) * 100 : 0

      return {
        name: team.name,
        completionRate: Math.round(completionRate),
        completed: teamCompleted,
        total: teamHouses,
      }
    })
    .sort((a, b) => b.completionRate - a.completionRate)
    .slice(0, 3) : legacyStats.topPerformingTeams
  
  // Use real-time stats with calculated fields
  const stats = realtimeStats.totalTeams > 0 ? {
    ...realtimeStats,
    vaccinationRate: realtimeStats.completionRate,
    topPerformingTeams,
    recentActivity: [],
  } : legacyStats

  useEffect(() => {
    loadStatistics()
  }, [])

  const loadStatistics = async () => {
    try {
      const [teams, allocations, vaccinations] = await Promise.all([
        getTeams(),
        getHouseAllocations(),
        getVaccinationRecords(),
      ])

      const activeTeams = (teams as any[]).filter((team: any) => team.status === "active")
      const totalHouses = (allocations as any[]).reduce((sum: number, alloc: any) => sum + (alloc.totalHouses || 0), 0)
      const completedHouses = (allocations as any[]).reduce((sum: number, alloc: any) => sum + (alloc.completedHouses || 0), 0)
      const totalVaccinations = (vaccinations as any[]).reduce((sum: number, record: any) => sum + (record.doses?.length || 0), 0)

      // Calculate top performing teams for legacy stats
      const teamPerformance: Array<{name: string, completionRate: number, completed: number, total: number}> = teams
        .map((team: any) => {
          const teamAllocations = allocations.filter((alloc: any) => alloc.teamId === team.id)
          const teamHouses = teamAllocations.reduce((sum: number, alloc: any) => sum + (alloc.totalHouses || 0), 0)
          const teamCompleted = teamAllocations.reduce((sum: number, alloc: any) => sum + (alloc.completedHouses || 0), 0)
          const completionRate = teamHouses > 0 ? (teamCompleted / teamHouses) * 100 : 0

          return {
            name: team.name,
            completionRate: Math.round(completionRate),
            completed: teamCompleted,
            total: teamHouses,
          }
        })
        .sort((a, b) => b.completionRate - a.completionRate)
        .slice(0, 3)

      // Set legacy stats for initial load compatibility
      setLegacyStats({
        totalTeams: teams.length,
        activeTeams: activeTeams.length,
        totalHouses,
        completedHouses,
        totalVaccinations,
        vaccinationRate: totalHouses > 0 ? Math.round((completedHouses / totalHouses) * 100) : 0,
        topPerformingTeams: teamPerformance,
        recentActivity: [],
      })

      setLoading(false)
    } catch (error) {
      console.error("Error loading statistics:", error)
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    )
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      <div>
        <h2 className="text-xl sm:text-2xl font-bold">Campaign Analytics</h2>
        <p className="text-sm sm:text-base text-muted-foreground">Real-time performance metrics and insights</p>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs sm:text-sm font-medium">Active Teams</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-lg sm:text-2xl font-bold">{stats.activeTeams}</div>
            <p className="text-xs text-muted-foreground">of {stats.totalTeams} total teams</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs sm:text-sm font-medium">House Coverage</CardTitle>
            <Home className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-lg sm:text-2xl font-bold text-blue-600">{stats.vaccinationRate}%</div>
            <p className="text-xs text-muted-foreground">
              {stats.completedHouses} of {stats.totalHouses} houses
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs sm:text-sm font-medium">Total Vaccinations</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-lg sm:text-2xl font-bold text-green-600">{stats.totalVaccinations}</div>
            <p className="text-xs text-muted-foreground">Doses administered</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs sm:text-sm font-medium">Campaign Status</CardTitle>
            <Shield className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-lg sm:text-2xl font-bold text-purple-600">Active</div>
            <p className="text-xs text-muted-foreground">Ongoing operations</p>
          </CardContent>
        </Card>
      </div>

      {/* Progress Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <BarChart3 className="h-5 w-5 mr-2" />
              Overall Progress
            </CardTitle>
            <CardDescription>Campaign completion status</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <div className="flex justify-between text-sm mb-2">
                <span>House Coverage</span>
                <span>{stats.vaccinationRate}%</span>
              </div>
              <Progress value={stats.vaccinationRate} className="h-3" />
              <p className="text-xs text-muted-foreground mt-1">{stats.completedHouses} houses completed</p>
            </div>

            <div>
              <div className="flex justify-between text-sm mb-2">
                <span>Team Utilization</span>
                <span>{stats.totalTeams > 0 ? Math.round((stats.activeTeams / stats.totalTeams) * 100) : 0}%</span>
              </div>
              <Progress
                value={stats.totalTeams > 0 ? (stats.activeTeams / stats.totalTeams) * 100 : 0}
                className="h-3"
              />
              <p className="text-xs text-muted-foreground mt-1">{stats.activeTeams} active teams</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <TrendingUp className="h-5 w-5 mr-2" />
              Top Performing Teams
            </CardTitle>
            <CardDescription>Teams with highest completion rates</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {stats.topPerformingTeams.map((team, index) => (
                <div key={index} className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <Badge variant="outline" className="w-6 h-6 p-0 flex items-center justify-center">
                      {index + 1}
                    </Badge>
                    <span className="text-sm font-medium">{team.name}</span>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-medium">{team.completionRate}%</div>
                    <div className="text-xs text-muted-foreground">
                      {team.completed}/{team.total}
                    </div>
                  </div>
                </div>
              ))}

              {stats.topPerformingTeams.length === 0 && (
                <div className="text-center py-4">
                  <p className="text-sm text-muted-foreground">No team data available</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center text-green-600">
              <TrendingUp className="h-5 w-5 mr-2" />
              Campaign Highlights
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-sm">Teams Deployed</span>
                <span className="text-sm font-medium">{stats.activeTeams}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm">Houses Covered</span>
                <span className="text-sm font-medium">{stats.completedHouses}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm">Vaccinations Given</span>
                <span className="text-sm font-medium">{stats.totalVaccinations}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center text-blue-600">
              <Calendar className="h-5 w-5 mr-2" />
              Daily Metrics
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-sm">Today's Progress</span>
                <span className="text-sm font-medium">Active</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm">Teams Working</span>
                <span className="text-sm font-medium">{stats.activeTeams}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm">Completion Rate</span>
                <span className="text-sm font-medium">{stats.vaccinationRate}%</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center text-purple-600">
              <MapPin className="h-5 w-5 mr-2" />
              Coverage Areas
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-sm">Total Areas</span>
                <span className="text-sm font-medium">All Sectors</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm">Active Areas</span>
                <span className="text-sm font-medium">Ongoing</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm">Coverage Status</span>
                <span className="text-sm font-medium">In Progress</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
