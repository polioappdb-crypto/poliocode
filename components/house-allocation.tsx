"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Home,
  MapPin,
  Users,
  Loader2,
  AlertTriangle,
  CheckCircle,
  Lock,
  Target,
  Settings,
  Shield
} from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import {
  createHouseAllocation,
  getHouseAllocations,
  getTeams,
  getCampaigns,
  updateHouseAllocation,
  updateCampaign
} from "@/lib/firebase-utils"
import type { HouseAllocation, Team, Campaign } from "@/lib/types"

export function HouseAllocation() {
  const { toast } = useToast()
  const [allocations, setAllocations] = useState<HouseAllocation[]>([])
  const [teams, setTeams] = useState<Team[]>([])
  const [campaigns, setCampaigns] = useState<Campaign[]>([])
  const [loading, setLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [selectedCampaign, setSelectedCampaign] = useState("")

  const [newAllocation, setNewAllocation] = useState({
    campaignId: "",
    teamId: "",
    houseRangeStart: "",
    houseRangeEnd: "",
    area: "",
  })

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      const [allocationsData, teamsData, campaignsData] = await Promise.all([
        getHouseAllocations(),
        getTeams(),
        getCampaigns()
      ])

      setAllocations(allocationsData.map((allocation: any) => ({
        ...allocation,
        completedHouses: allocation.completedHouses || 0,
        isLocked: allocation.isLocked || false,
      })) as HouseAllocation[])

      setTeams(teamsData.filter((team: any) => team.status === "active") as Team[])

      setCampaigns(campaignsData.filter((campaign: any) =>
        campaign.status === 'scheduled' || campaign.status === 'active'
      ) as Campaign[])

      setLoading(false)
    } catch (error) {
      console.error("Error loading data:", error)
      toast({
        title: "Loading Failed",
        description: "Failed to load allocation data",
        variant: "destructive",
      })
      setLoading(false)
    }
  }

  const validateAllocation = () => {
    const errors: string[] = []

    if (!newAllocation.campaignId) {
      errors.push("Campaign selection is required")
    }

    if (!newAllocation.teamId) {
      errors.push("Team selection is required")
    }

    if (!newAllocation.houseRangeStart || !newAllocation.houseRangeEnd) {
      errors.push("House range is required")
    }

    if (!newAllocation.area.trim()) {
      errors.push("Area description is required")
    }

    const startNum = parseInt(newAllocation.houseRangeStart)
    const endNum = parseInt(newAllocation.houseRangeEnd)

    if (isNaN(startNum) || isNaN(endNum)) {
      errors.push("House numbers must be valid integers")
    }

    if (startNum >= endNum) {
      errors.push("End house number must be greater than start house number")
    }

    // Check campaign and team compatibility
    const selectedCampaignData = campaigns.find(c => c.id === newAllocation.campaignId)
    if (selectedCampaignData && !selectedCampaignData.assignedTeams.includes(newAllocation.teamId)) {
      errors.push("Selected team is not assigned to the selected campaign")
    }

    // Check for overlapping allocations within the same campaign
    const campaignAllocations = allocations.filter(a => a.campaignId === newAllocation.campaignId)
    const overlapping = campaignAllocations.some(allocation => {
      const [existingStart, existingEnd] = allocation.houseRange.split('-').map(Number)
      return (
        (startNum >= existingStart && startNum <= existingEnd) ||
        (endNum >= existingStart && endNum <= existingEnd) ||
        (startNum <= existingStart && endNum >= existingEnd)
      )
    })

    if (overlapping) {
      errors.push("House range overlaps with existing allocation in this campaign")
    }

    // Check if team is already assigned to multiple campaigns (business rule)
    const teamCampaigns = allocations
      .filter(a => a.teamId === newAllocation.teamId)
      .map(a => a.campaignId)
      .filter((id, index, arr) => arr.indexOf(id) === index)

    if (teamCampaigns.length > 0 && !teamCampaigns.includes(newAllocation.campaignId)) {
      errors.push("Team is already assigned to another campaign. Teams can only work on one campaign at a time.")
    }

    return errors
  }

  const handleCreateAllocation = async () => {
    const validationErrors = validateAllocation()

    if (validationErrors.length > 0) {
      toast({
        title: "Validation Failed",
        description: validationErrors.join('. '),
        variant: "destructive",
      })
      return
    }

    setIsSubmitting(true)

    try {
      const startNum = parseInt(newAllocation.houseRangeStart)
      const endNum = parseInt(newAllocation.houseRangeEnd)
      const totalHouses = endNum - startNum + 1

      const team = teams.find(t => t.id === newAllocation.teamId)
      const campaign = campaigns.find(c => c.id === newAllocation.campaignId)
      const houseRange = `${newAllocation.houseRangeStart}-${newAllocation.houseRangeEnd}`

      // Create the allocation
      await createHouseAllocation({
        campaignId: newAllocation.campaignId,
        campaignName: campaign?.name || "",
        teamId: newAllocation.teamId,
        teamName: team?.name || "",
        houseRange,
        houseNumbers: Array.from({ length: totalHouses }, (_, i) => startNum + i),
        area: newAllocation.area,
        totalHouses,
        completedHouses: 0,
        status: "assigned",
        isLocked: false, // Can be reassigned until campaign becomes active
      })

      // Update campaign team allocations
      if (campaign) {
        const updatedTeamAllocations = campaign.teamAllocations.map(ta => {
          if (ta.teamId === newAllocation.teamId) {
            return {
              ...ta,
              houseRanges: [...ta.houseRanges, houseRange],
              allocatedHouses: ta.allocatedHouses + totalHouses
            }
          }
          return ta
        })

        await updateCampaign(campaign.id, {
          teamAllocations: updatedTeamAllocations
        })
      }

      setNewAllocation({
        campaignId: "",
        teamId: "",
        houseRangeStart: "",
        houseRangeEnd: "",
        area: ""
      })

      await loadData()

      toast({
        title: "Allocation Created Successfully",
        description: `${totalHouses} houses (${houseRange}) assigned to ${team?.name} in ${campaign?.name}`,
      })
    } catch (error) {
      console.error("Error creating allocation:", error)
      toast({
        title: "Creation Failed",
        description: "Unable to create house allocation. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleLockAllocation = async (allocation: HouseAllocation) => {
    try {
      await updateHouseAllocation(allocation.id, {
        isLocked: true
      })

      await loadData()

      toast({
        title: "Allocation Locked",
        description: `House range ${allocation.houseRange} is now locked and cannot be reassigned`,
      })
    } catch (error) {
      console.error("Error locking allocation:", error)
      toast({
        title: "Lock Failed",
        description: "Unable to lock allocation",
        variant: "destructive",
      })
    }
  }
  const handleUnlockAllocation = async (allocation: HouseAllocation) => {
    try {
      await updateHouseAllocation(allocation.id, {
        isLocked: false
      })

      await loadData()

      toast({
        title: "Allocation Unlocked",
        description: `House range ${allocation.houseRange} is now unlocked`,
      })
    } catch (error) {
      console.error("Error unlocking allocation:", error)
      toast({
        title: "Unlock Failed",
        description: "Unable to unlock allocation",
        variant: "destructive",
      })
    }
  }

  const getAvailableTeamsForCampaign = (campaignId: string) => {
    const campaign = campaigns.find(c => c.id === campaignId)
    if (!campaign) return []

    return teams.filter(team => campaign.assignedTeams.includes(team.id))
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed":
        return "default"
      case "in-progress":
        return "secondary"
      case "assigned":
        return "outline"
      default:
        return "outline"
    }
  }

  const getStatusIcon = (allocation: HouseAllocation) => {
    if (allocation.isLocked) {
      return <Lock className="h-4 w-4" />
    }

    switch (allocation.status) {
      case "completed":
        return <CheckCircle className="h-4 w-4" />
      case "in-progress":
        return <Target className="h-4 w-4" />
      default:
        return <Home className="h-4 w-4" />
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
        <h2 className="text-xl sm:text-2xl font-bold">House Allocation Management</h2>
        <p className="text-sm sm:text-base text-muted-foreground">
          Assign house ranges to teams with campaign-based validation and conflict prevention
        </p>
      </div>

      {/* Allocation Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs sm:text-sm font-medium">Total Allocations</CardTitle>
            <Home className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-lg sm:text-2xl font-bold">{allocations.length}</div>
            <p className="text-xs text-muted-foreground">Active allocations</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs sm:text-sm font-medium">Total Houses</CardTitle>
            <MapPin className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-lg sm:text-2xl font-bold text-blue-600">
              {allocations.reduce((sum, alloc) => sum + alloc.totalHouses, 0)}
            </div>
            <p className="text-xs text-muted-foreground">Houses assigned</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs sm:text-sm font-medium">Completed Houses</CardTitle>
            <CheckCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-lg sm:text-2xl font-bold text-green-600">
              {allocations.reduce((sum, alloc) => sum + alloc.completedHouses, 0)}
            </div>
            <p className="text-xs text-muted-foreground">Vaccinations done</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs sm:text-sm font-medium">Locked Allocations</CardTitle>
            <Lock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-lg sm:text-2xl font-bold text-purple-600">
              {allocations.filter(alloc => alloc.isLocked).length}
            </div>
            <p className="text-xs text-muted-foreground">Cannot be reassigned</p>
          </CardContent>
        </Card>
      </div>

      {/* Validation Rules Alert */}
      <Alert>
        <Shield className="h-4 w-4" />
        <AlertDescription>
          <strong>Allocation Rules:</strong> Teams can only be assigned to one campaign at a time.
          House ranges cannot overlap within the same campaign. Once a campaign becomes active, allocations are locked.
        </AlertDescription>
      </Alert>

      {/* Create New Allocation */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Settings className="h-5 w-5 mr-2" />
            Create House Allocation
          </CardTitle>
          <CardDescription>
            Assign house ranges to teams with automatic validation and conflict detection
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Campaign Selection */}
          <div className="space-y-2">
            <Label htmlFor="campaign">Select Campaign *</Label>
            <Select
              value={newAllocation.campaignId}
              onValueChange={(value) => setNewAllocation({
                ...newAllocation,
                campaignId: value,
                teamId: "" // Reset team when campaign changes
              })}
            >
              <SelectTrigger>
                <SelectValue placeholder="Choose a campaign" />
              </SelectTrigger>
              <SelectContent>
                {campaigns.map((campaign) => (
                  <SelectItem key={campaign.id} value={campaign.id}>
                    {campaign.name} ({campaign.status}) - {campaign.assignedTeams.length} teams
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Team Selection */}
            <div className="space-y-2">
              <Label htmlFor="team">Select Team *</Label>
              <Select
                value={newAllocation.teamId}
                onValueChange={(value) => setNewAllocation({ ...newAllocation, teamId: value })}
                disabled={!newAllocation.campaignId}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Choose a team" />
                </SelectTrigger>
                <SelectContent>
                  {getAvailableTeamsForCampaign(newAllocation.campaignId).map((team) => (
                    <SelectItem key={team.id} value={team.id}>
                      {team.name} ({team.members.length} members)
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Area */}
            <div className="space-y-2">
              <Label htmlFor="area">Area/District *</Label>
              <Input
                id="area"
                placeholder="e.g., North District, Block A"
                value={newAllocation.area}
                onChange={(e) => setNewAllocation({ ...newAllocation, area: e.target.value })}
              />
            </div>

            {/* House Range Start */}
            <div className="space-y-2">
              <Label htmlFor="houseStart">Start House Number *</Label>
              <Input
                id="houseStart"
                type="number"
                placeholder="e.g., 1"
                value={newAllocation.houseRangeStart}
                onChange={(e) => setNewAllocation({ ...newAllocation, houseRangeStart: e.target.value })}
              />
            </div>

            {/* House Range End */}
            <div className="space-y-2">
              <Label htmlFor="houseEnd">End House Number *</Label>
              <Input
                id="houseEnd"
                type="number"
                placeholder="e.g., 50"
                value={newAllocation.houseRangeEnd}
                onChange={(e) => setNewAllocation({ ...newAllocation, houseRangeEnd: e.target.value })}
              />
            </div>
          </div>

          {/* Allocation Preview */}
          {newAllocation.houseRangeStart && newAllocation.houseRangeEnd && (
            <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <h4 className="font-medium mb-2">Allocation Preview</h4>
              <div className="text-sm space-y-1">
                <p><strong>Houses:</strong> {newAllocation.houseRangeStart} - {newAllocation.houseRangeEnd}</p>
                <p><strong>Total Count:</strong> {
                  parseInt(newAllocation.houseRangeEnd) - parseInt(newAllocation.houseRangeStart) + 1
                } houses</p>
                <p><strong>Campaign:</strong> {campaigns.find(c => c.id === newAllocation.campaignId)?.name}</p>
                <p><strong>Team:</strong> {teams.find(t => t.id === newAllocation.teamId)?.name}</p>
              </div>
            </div>
          )}

          <Button
            onClick={handleCreateAllocation}
            className="w-full polio-glow"
            disabled={isSubmitting || campaigns.length === 0}
          >
            {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Create Allocation
          </Button>
        </CardContent>
      </Card>

      {/* Current Allocations */}
      <div className="space-y-4">
        <h3 className="text-lg font-semibold">Current Allocations</h3>

        {allocations.length === 0 ? (
          <Card>
            <CardContent className="text-center py-8">
              <Home className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium mb-2">No Allocations Created</h3>
              <p className="text-muted-foreground">Create house allocations to assign work to teams</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4">
            {allocations.map((allocation) => (
              <Card key={allocation.id}>
                <CardContent className="p-4">
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-4 gap-4">
                    <div className="flex items-center space-x-3">
                      <div className="flex items-center justify-center w-12 h-12 bg-blue-100 rounded-lg">
                        {getStatusIcon(allocation)}
                      </div>
                      <div>
                        <h3 className="font-semibold">{allocation.teamName}</h3>
                        <p className="text-sm text-muted-foreground">
                          Houses {allocation.houseRange} • {allocation.area}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Campaign: {allocation.campaignName}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Badge variant={getStatusColor(allocation.status)}>
                        {allocation.status}
                      </Badge>
                      {allocation.isLocked && (
                        <Badge variant="destructive">
                          <Lock className="h-3 w-3 mr-1" />
                          Locked
                        </Badge>
                      )}
                      {!allocation.isLocked && allocation.status === 'assigned' && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleLockAllocation(allocation)}
                        >
                          Lock
                        </Button>
                      )}
                      {allocation.isLocked && (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => handleUnlockAllocation(allocation)}
                        >
                          Unlock
                        </Button>
                      )}

                    </div>
                  </div>

                  {/* Progress Details */}
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <div>
                      <p className="text-sm font-medium">Total Houses</p>
                      <p className="text-lg font-bold text-blue-600">{allocation.totalHouses}</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium">Completed</p>
                      <p className="text-lg font-bold text-green-600">{allocation.completedHouses}</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium">Remaining</p>
                      <p className="text-lg font-bold text-orange-600">
                        {allocation.totalHouses - allocation.completedHouses}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm font-medium">Progress</p>
                      <p className="text-lg font-bold text-purple-600">
                        {allocation.totalHouses > 0
                          ? Math.round((allocation.completedHouses / allocation.totalHouses) * 100)
                          : 0}%
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}