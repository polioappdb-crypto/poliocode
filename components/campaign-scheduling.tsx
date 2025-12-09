"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Checkbox } from "@/components/ui/checkbox"

import {
  Calendar,
  Users,
  MapPin,
  Loader2,
  CheckCircle,
  AlertTriangle,
  Plus,
  Target,
  Clock
} from "lucide-react"

import { useToast } from "@/hooks/use-toast"
import {
  createCampaign,
  getCampaigns,
  getTeams,
  getHouseAllocations,
  updateCampaign,
  createHouseAllocation,
  deleteCampaign,
} from "@/lib/firebase-utils"

import type { Campaign, Team, HouseAllocation } from "@/lib/types"


export function CampaignScheduling() {
  const { toast } = useToast()
  const [campaigns, setCampaigns] = useState<Campaign[]>([])
  const [teams, setTeams] = useState<Team[]>([])
  const [allocations, setAllocations] = useState<HouseAllocation[]>([])
  const [loading, setLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [showTeamAssignment, setShowTeamAssignment] = useState(false)
  const [selectedCampaign, setSelectedCampaign] = useState<Campaign | null>(null)

  const [newCampaign, setNewCampaign] = useState({
    name: "",
    startDate: "",
    endDate: "",
    duration: "3",
    totalHouses: "",
    selectedTeams: [] as string[],
  })

  const [teamAssignments, setTeamAssignments] = useState<{
    [teamId: string]: {
      houseRanges: string[]
      allocatedHouses: number
    }
  }>({})

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      const [campaignsData, teamsData, allocationsData] = await Promise.all([
        getCampaigns(),
        getTeams(),
        getHouseAllocations()
      ])

      setCampaigns(campaignsData.map((campaign: any) => ({
        id: campaign.id,
        name: campaign.name || '',
        startDate: campaign.startDate || '',
        endDate: campaign.endDate || '',
        duration: campaign.duration || 0,
        totalHouses: campaign.totalHouses || 0,
        status: campaign.status || 'scheduled',
        assignedTeams: campaign.assignedTeams || [],
        teamAllocations: campaign.teamAllocations || [],
        canModifyTeams: campaign.canModifyTeams !== false,
        createdAt: campaign.createdAt,
      })))

      setTeams(teamsData as Team[])
      setAllocations(allocationsData as HouseAllocation[])
      setLoading(false)
    } catch (error) {
      console.error("Error loading data:", error)
      setLoading(false)
    }
  }

  const validateCampaignCreation = () => {
    const errors: string[] = []

    if (!newCampaign.name.trim()) {
      errors.push("Campaign name is required")
    }

    if (!newCampaign.startDate) {
      errors.push("Start date is required")
    }

    if (!newCampaign.totalHouses || parseInt(newCampaign.totalHouses) <= 0) {
      errors.push("Valid total houses count is required")
    }

    if (newCampaign.selectedTeams.length === 0) {
      errors.push("At least one team must be selected")
    }

    // Check for team conflicts - teams can only be in one active campaign
    const activeTeams = campaigns
      .filter(c => c.status === 'active' || c.status === 'scheduled')
      .flatMap(c => c.assignedTeams)

    const conflictingTeams = newCampaign.selectedTeams.filter(teamId =>
      activeTeams.includes(teamId)
    )

    if (conflictingTeams.length > 0) {
      const conflictingTeamNames = conflictingTeams.map(id =>
        teams.find(t => t.id === id)?.name
      ).join(', ')
      errors.push(`Teams already assigned to active campaigns: ${conflictingTeamNames}`)
    }

    return errors
  }

  const handleDeactivateCampaign = async (campaign: Campaign) => {
    try {
      await updateCampaign(campaign.id, { status: "scheduled", canModifyTeams: true })
      await loadData()
      toast({
        title: "Campaign Deactivated",
        description: `${campaign.name} has been moved back to scheduled status.`,
      })
    } catch (error) {
      console.error("Error deactivating campaign:", error)
      toast({
        title: "Deactivation Failed",
        description: "Unable to deactivate campaign.",
        variant: "destructive",
      })
    }
  }
  // ✅ Create Campaign Handler (add this)
  const handleCreateCampaign = async () => {
    const validationErrors = validateCampaignCreation()
    if (validationErrors.length > 0) {
      toast({
        title: "Validation Failed",
        description: validationErrors.join(". "),
        variant: "destructive",
      })
      return
    }

    setIsSubmitting(true)
    try {
      // calculate end date from start + duration (duration is string like "3")
      const start = new Date(newCampaign.startDate)
      const durationDays = parseInt(newCampaign.duration || "0", 10) || 0
      const end = new Date(start)
      end.setDate(start.getDate() + durationDays)

      const campaignData: Partial<Campaign> = {
        name: newCampaign.name,
        startDate: newCampaign.startDate,
        endDate: end.toISOString().split("T")[0],
        duration: durationDays,
        totalHouses: parseInt(newCampaign.totalHouses || "0", 10) || 0,
        status: "scheduled",
        assignedTeams: newCampaign.selectedTeams,
        teamAllocations: newCampaign.selectedTeams.map((teamId) => {
          const team = teams.find((t) => t.id === teamId)
          return {
            teamId,
            teamName: team?.name || "",
            houseRanges: [],
            allocatedHouses: 0,
          }
        }),
        canModifyTeams: true,
      }

      await createCampaign(campaignData)

      toast({
        title: "Campaign Created",
        description: `${newCampaign.name} created successfully.`,
      })

      // reset form
      setNewCampaign({
        name: "",
        startDate: "",
        endDate: "",
        duration: "3",
        totalHouses: "",
        selectedTeams: [],
      })

      await loadData()
    } catch (error) {
      console.error("Error creating campaign:", error)
      toast({
        title: "Creation Failed",
        description: "Unable to create campaign. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }
  const handleDeleteCampaign = async (campaignId: string) => {
    if (!confirm("Are you sure you want to delete this campaign? This action cannot be undone.")) return
    try {
      await deleteCampaign(campaignId)
      await loadData()
      toast({
        title: "Campaign Deleted",
        description: "The campaign has been successfully deleted.",
      })
    } catch (error) {
      console.error("Error deleting campaign:", error)
      toast({
        title: "Deletion Failed",
        description: "Unable to delete campaign.",
        variant: "destructive",
      })
    }
  }

  const handleTeamSelection = (teamId: string, checked: boolean) => {
    if (checked) {
      setNewCampaign(prev => ({
        ...prev,
        selectedTeams: [...prev.selectedTeams, teamId]
      }))
    } else {
      setNewCampaign(prev => ({
        ...prev,
        selectedTeams: prev.selectedTeams.filter(id => id !== teamId)
      }))
    }
  }

  const handleActivateCampaign = async (campaign: Campaign) => {
    try {
      // Check if campaign has proper team allocations
      const hasAllocations = campaign.teamAllocations.some(ta => ta.allocatedHouses > 0)

      if (!hasAllocations) {
        toast({
          title: "Cannot Activate Campaign",
          description: "Please assign house ranges to teams before activating the campaign",
          variant: "destructive",
        })
        return
      }

      await updateCampaign(campaign.id, {
        status: "active",
        canModifyTeams: false, // Lock team assignments once active
      })

      await loadData()

      toast({
        title: "Campaign Activated",
        description: `${campaign.name} is now active and teams can start work`,
      })
    } catch (error) {
      console.error("Error activating campaign:", error)
      toast({
        title: "Activation Failed",
        description: "Unable to activate campaign",
        variant: "destructive",
      })
    }
  }

  const availableTeams = teams.filter(team => {
    // Filter teams that are not assigned to other active/scheduled campaigns
    const assignedToOtherCampaigns = campaigns
      .filter(c => c.status === 'active' || c.status === 'scheduled')
      .flatMap(c => c.assignedTeams)

    return team.status === 'active' && !assignedToOtherCampaigns.includes(team.id)
  })

  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed":
        return "default"
      case "active":
        return "default"
      case "scheduled":
        return "secondary"
      case "cancelled":
        return "destructive"
      default:
        return "outline"
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "completed":
        return <CheckCircle className="h-4 w-4" />
      case "active":
        return <Target className="h-4 w-4" />
      case "scheduled":
        return <Clock className="h-4 w-4" />
      default:
        return <Calendar className="h-4 w-4" />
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
        <h2 className="text-xl sm:text-2xl font-bold">Campaign Management</h2>
        <p className="text-sm sm:text-base text-muted-foreground">Create, manage, and monitor vaccination campaigns with team assignments</p>
      </div>

      {/* Campaign Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs sm:text-sm font-medium">Total Campaigns</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-lg sm:text-2xl font-bold">{campaigns.length}</div>
            <p className="text-xs text-muted-foreground">All time</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs sm:text-sm font-medium">Active Campaigns</CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-lg sm:text-2xl font-bold text-green-600">
              {campaigns.filter(campaign => campaign.status === "active").length}
            </div>
            <p className="text-xs text-muted-foreground">Currently running</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs sm:text-sm font-medium">Available Teams</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-lg sm:text-2xl font-bold text-blue-600">
              {availableTeams.length}
            </div>
            <p className="text-xs text-muted-foreground">Ready for assignment</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs sm:text-sm font-medium">Houses Allocated</CardTitle>
            <MapPin className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-lg sm:text-2xl font-bold text-purple-600">
              {allocations.reduce((sum, alloc) => sum + alloc.totalHouses, 0)}
            </div>
            <p className="text-xs text-muted-foreground">Total assigned</p>
          </CardContent>
        </Card>
      </div>

      {/* Validation Alerts */}
      {availableTeams.length === 0 && (
        <Alert>
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            <strong>No Available Teams:</strong> All teams are currently assigned to active campaigns.
            Create new teams or wait for current campaigns to complete.
          </AlertDescription>
        </Alert>
      )}

      {/* Create New Campaign */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Plus className="h-5 w-5 mr-2" />
            Create New Campaign
          </CardTitle>
          <CardDescription>Set up a new vaccination campaign with team assignments and validation</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="campaignName">Campaign Name *</Label>
              <Input
                id="campaignName"
                placeholder="e.g., Spring 2024 Campaign"
                value={newCampaign.name}
                onChange={(e) => setNewCampaign({ ...newCampaign, name: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="totalHouses">Total Houses *</Label>
              <Input
                id="totalHouses"
                type="number"
                placeholder="Number of houses to cover"
                value={newCampaign.totalHouses}
                onChange={(e) => setNewCampaign({ ...newCampaign, totalHouses: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="startDate">Start Date *</Label>
              <Input
                id="startDate"
                type="date"
                value={newCampaign.startDate}
                onChange={(e) => setNewCampaign({ ...newCampaign, startDate: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="duration">Duration (Days) *</Label>
              <Select
                value={newCampaign.duration}
                onValueChange={(value) => setNewCampaign({ ...newCampaign, duration: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select duration" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">1 Day</SelectItem>
                  <SelectItem value="3">3 Days</SelectItem>
                  <SelectItem value="5">5 Days</SelectItem>
                  <SelectItem value="7">1 Week</SelectItem>
                  <SelectItem value="14">2 Weeks</SelectItem>
                  <SelectItem value="30">1 Month</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Team Selection */}
          <div className="space-y-3">
            <Label>Select Teams for Campaign *</Label>
            {availableTeams.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {availableTeams.map((team) => (
                  <div key={team.id} className="flex items-center space-x-2 p-3 border rounded-lg">
                    <Checkbox
                      id={`team-${team.id}`}
                      checked={newCampaign.selectedTeams.includes(team.id)}
                      onCheckedChange={(checked) => handleTeamSelection(team.id, checked as boolean)}
                    />
                    <Label htmlFor={`team-${team.id}`} className="flex-1 cursor-pointer">
                      <div>
                        <p className="font-medium">{team.name}</p>
                        <p className="text-sm text-muted-foreground">
                          {team.members.length} members • {team.housesAssigned || 0} houses assigned
                        </p>
                      </div>
                    </Label>
                  </div>
                ))}
              </div>
            ) : (
              <Alert>
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription>
                  No teams are available for assignment. All active teams are currently assigned to other campaigns.
                </AlertDescription>
              </Alert>
            )}
          </div>

          {/* Selected Teams Summary */}
          {newCampaign.selectedTeams.length > 0 && (
            <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <h4 className="font-medium mb-2">Selected Teams ({newCampaign.selectedTeams.length})</h4>
              <div className="space-y-1">
                {newCampaign.selectedTeams.map(teamId => {
                  const team = teams.find(t => t.id === teamId)
                  return (
                    <div key={teamId} className="text-sm">
                      • {team?.name} ({team?.members.length} members)
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          <Button
            onClick={handleCreateCampaign}
            className="w-full polio-glow"
            disabled={isSubmitting || availableTeams.length === 0}
          >
            {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Create Campaign
          </Button>
        </CardContent>
      </Card>

      {/* Existing Campaigns */}
      <div className="space-y-4">
        <h3 className="text-lg font-semibold">Existing Campaigns</h3>

        {campaigns.length === 0 ? (
          <Card>
            <CardContent className="text-center py-8">
              <Calendar className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium mb-2">No Campaigns Created</h3>
              <p className="text-muted-foreground">Create your first vaccination campaign to get started</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4">
            {campaigns.map((campaign) => (
              <Card key={campaign.id}>
                <CardContent className="p-4">
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-4 gap-4">
                    <div className="flex items-center space-x-3">
                      <div className="flex items-center justify-center w-12 h-12 bg-blue-100 rounded-lg">
                        {getStatusIcon(campaign.status)}
                      </div>
                      <div>
                        <h3 className="font-semibold">{campaign.name}</h3>
                        <p className="text-sm text-muted-foreground">
                          {campaign.startDate} • {campaign.duration} days • {campaign.totalHouses} houses
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Badge variant={getStatusColor(campaign.status)}>
                        {campaign.status}
                      </Badge>

                      {campaign.status === 'scheduled' && (
                        <>
                          <Button
                            size="sm"
                            onClick={() => handleActivateCampaign(campaign)}
                            className="polio-glow"
                          >
                            Activate
                          </Button>

                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => handleDeleteCampaign(campaign.id)}
                            className="polio-glow"
                          >
                            Delete
                          </Button>
                        </>
                      )}

                      {campaign.status === 'active' && (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => handleDeactivateCampaign(campaign)}
                          className="polio-glow"
                        >
                          Deactivate
                        </Button>
                      )}
                    </div>

                  </div>

                  {/* Campaign Details */}
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
                    <div>
                      <p className="text-sm font-medium">Assigned Teams</p>
                      <p className="text-lg font-bold text-blue-600">{campaign.assignedTeams.length}</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium">Total Houses</p>
                      <p className="text-lg font-bold text-green-600">{campaign.totalHouses}</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium">Allocated Houses</p>
                      <p className="text-lg font-bold text-purple-600">
                        {campaign.teamAllocations.reduce((sum, ta) => sum + ta.allocatedHouses, 0)}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm font-medium">Progress</p>
                      <p className="text-lg font-bold text-orange-600">
                        {campaign.totalHouses > 0
                          ? Math.round((campaign.teamAllocations.reduce((sum, ta) => sum + ta.allocatedHouses, 0) / campaign.totalHouses) * 100)
                          : 0}%
                      </p>
                    </div>
                  </div>

                  {/* Team Assignments */}
                  {campaign.teamAllocations.length > 0 && (
                    <div className="pt-4 border-t">
                      <h4 className="font-medium mb-2">Team Assignments</h4>
                      <div className="grid gap-2">
                        {campaign.teamAllocations.map((ta, index) => (
                          <div key={index} className="flex justify-between items-center text-sm">
                            <span>{ta.teamName}</span>
                            <span className="text-muted-foreground">
                              {ta.allocatedHouses} houses • {ta.houseRanges.join(', ')}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}