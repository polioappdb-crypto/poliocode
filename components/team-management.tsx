"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Plus, Users, Edit, Trash2, Eye, Loader2, Copy, CheckCircle, Info } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { createTeam, updateTeam, deleteTeam, subscribeToTeams } from "@/lib/firebase-utils"
import { generateTeamCredentials, createTeamAccount } from "@/lib/auth-utils"
import { debugTeams, migrateExistingTeams } from "@/lib/team-migration"

interface Team {
  id: string
  name: string
  members: string[]
  status: "active" | "inactive"
  housesAssigned: number
  housesCompleted: number
  createdAt: any
  loginCredentials?: {
    email: string
    password: string
  }
}

export function TeamManagement() {
  const { toast } = useToast()
  const [teams, setTeams] = useState<Team[]>([])
  const [loading, setLoading] = useState(true)
  const [newTeam, setNewTeam] = useState({
    name: "",
    member1: "",
    member2: "",
  })
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [createdCredentials, setCreatedCredentials] = useState<any>(null)
  const [openTeamId, setOpenTeamId] = useState<string | null>(null)

  useEffect(() => {
    const unsubscribe = subscribeToTeams((teamsData) => {
      setTeams(
        teamsData.map((team) => ({
          ...team,
          housesAssigned: team.housesAssigned || 0,
          housesCompleted: team.housesCompleted || 0,
        })),
      )
      setLoading(false)
    })

    return () => unsubscribe()
  }, [])

  const handleCreateTeam = async () => {
    if (!newTeam.name || !newTeam.member1 || !newTeam.member2) {
      toast({
        title: "Missing Information",
        description: "Please fill in all required fields",
        variant: "destructive",
      })
      return
    }

    setIsSubmitting(true)

    try {
      // Generate team credentials (no Firebase Auth account needed)
      const credentials = generateTeamCredentials(newTeam.name)

      // Create team document in Firestore with embedded credentials
      const teamDoc = await createTeam({
        name: newTeam.name,
        members: [newTeam.member1, newTeam.member2],
        status: "active",
        housesAssigned: 0,
        housesCompleted: 0,
        loginCredentials: {
          email: credentials.email,
          password: credentials.password,
        },
      })

      setCreatedCredentials({
        teamName: newTeam.name,
        email: credentials.email,
        password: credentials.password,
      })

      setNewTeam({ name: "", member1: "", member2: "" })

      toast({
        title: "Team Created",
        description: `Team "${newTeam.name}" created successfully!`,
      })

    } catch (error: any) {
      console.error('Team creation error:', error)

      toast({
        title: "Creation Failed",
        description: "Unable to create team. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDeleteTeam = async (teamId: string) => {
    try {
      await deleteTeam(teamId)
      toast({
        title: "Team Deleted",
        description: "Team and all associated data have been completely removed",
      })
    } catch (error) {
      toast({
        title: "Deletion Failed",
        description: "Unable to delete team",
        variant: "destructive",
      })
    }
  }

  const handleToggleStatus = async (teamId: string, currentStatus: string) => {
    try {
      const newStatus = currentStatus === "active" ? "inactive" : "active"
      await updateTeam(teamId, { status: newStatus })
      toast({
        title: "Status Updated",
        description: `Team ${newStatus === "active" ? "activated" : "deactivated"}`,
      })
    } catch (error) {
      toast({
        title: "Update Failed",
        description: "Unable to update team status",
        variant: "destructive",
      })
    }
  }

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text)
    toast({
      title: "Copied",
      description: "Credentials copied to clipboard",
    })
  }

  const closeCredentialsDialog = () => {
    setCreatedCredentials(null)
    setIsCreateDialogOpen(false)
  }

  // Debug functions (temporary)
  const handleDebugTeams = async () => {
    try {
      await debugTeams()
      toast({
        title: "Debug Complete",
        description: "Check browser console for team information",
      })
    } catch (error) {
      toast({
        title: "Debug Failed",
        description: "Error debugging teams",
        variant: "destructive",
      })
    }
  }

  const handleMigrateTeams = async () => {
    try {
      await migrateExistingTeams()
      toast({
        title: "Migration Complete",
        description: "Teams have been migrated. Check console for details.",
      })
    } catch (error) {
      toast({
        title: "Migration Failed",
        description: "Error migrating teams",
        variant: "destructive",
      })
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
        <h2 className="text-xl sm:text-2xl font-bold">Team Management</h2>
        <p className="text-sm sm:text-base text-muted-foreground">Create, manage, and monitor vaccination teams</p>
      </div>

      {/* Team Performance Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs sm:text-sm font-medium">Total Teams</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-lg sm:text-2xl font-bold">{teams.length}</div>
            <p className="text-xs text-muted-foreground">All registered teams</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs sm:text-sm font-medium">Active Teams</CardTitle>
            <CheckCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-lg sm:text-2xl font-bold text-green-600">
              {teams.filter(team => team.status === "active").length}
            </div>
            <p className="text-xs text-muted-foreground">Currently deployed</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs sm:text-sm font-medium">Team Utilization</CardTitle>
            <Edit className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-lg sm:text-2xl font-bold text-blue-600">
              {teams.length > 0 ? Math.round((teams.filter(team => team.status === "active").length / teams.length) * 100) : 0}%
            </div>
            <p className="text-xs text-muted-foreground">Capacity used</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs sm:text-sm font-medium">Avg Performance</CardTitle>
            <Loader2 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-lg sm:text-2xl font-bold text-purple-600">
              {teams.length > 0 ? Math.round(teams.reduce((sum, team) => {
                const rate = team.housesAssigned > 0 ? (team.housesCompleted / team.housesAssigned) * 100 : 0
                return sum + rate
              }, 0) / teams.length) : 0}%
            </div>
            <p className="text-xs text-muted-foreground">Completion rate</p>
          </CardContent>
        </Card>
      </div>

      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex-1">
          <h3 className="text-lg font-semibold">Team Operations</h3>
          <p className="text-sm text-muted-foreground">Manage team credentials and assignments</p>
        </div>

        <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button className="w-full sm:w-auto">
              <Plus className="h-4 w-4 mr-2" />
              Create Team
            </Button>
          </DialogTrigger>
          <DialogContent className="w-[95vw] max-w-md mx-auto">
            <DialogHeader>
              <DialogTitle>Create New Team</DialogTitle>
              <DialogDescription>Create a vaccination team with login credentials</DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="teamName">Team Name</Label>
                <Input
                  id="teamName"
                  placeholder="e.g., Team Alpha"
                  value={newTeam.name}
                  onChange={(e) => setNewTeam({ ...newTeam, name: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="member1">Worker 1 Name</Label>
                <Input
                  id="member1"
                  placeholder="First worker name"
                  value={newTeam.member1}
                  onChange={(e) => setNewTeam({ ...newTeam, member1: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="member2">Worker 2 Name</Label>
                <Input
                  id="member2"
                  placeholder="Second worker name"
                  value={newTeam.member2}
                  onChange={(e) => setNewTeam({ ...newTeam, member2: e.target.value })}
                />
              </div>
              <Button onClick={handleCreateTeam} className="w-full" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {isSubmitting ? "Creating Team..." : "Create Team & Generate Login"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Credentials Display Dialog */}
      {createdCredentials && (
        <Dialog open={!!createdCredentials} onOpenChange={() => setCreatedCredentials(null)}>
          <DialogContent className="w-[95vw] max-w-md mx-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center">
                <CheckCircle className="h-5 w-5 mr-2 text-green-600" />
                Team Created Successfully
              </DialogTitle>
              <DialogDescription>Save these login credentials for {createdCredentials.teamName}</DialogDescription>
            </DialogHeader>

            <Alert>
              <Info className="h-4 w-4" />
              <AlertTitle>Important</AlertTitle>
              <AlertDescription>
                Share these credentials with the team members. They cannot be recovered later.
              </AlertDescription>
            </Alert>

            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Email</Label>
                <div className="flex items-center space-x-2">
                  <Input value={createdCredentials.email} readOnly className="bg-gray-50" />
                  <Button variant="outline" size="icon" onClick={() => copyToClipboard(createdCredentials.email)}>
                    <Copy className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              <div className="space-y-2">
                <Label>Password</Label>
                <div className="flex items-center space-x-2">
                  <Input value={createdCredentials.password} readOnly className="bg-gray-50" />
                  <Button variant="outline" size="icon" onClick={() => copyToClipboard(createdCredentials.password)}>
                    <Copy className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              <Button onClick={closeCredentialsDialog} className="w-full">
                I've Saved the Credentials
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}

      <div className="grid gap-4">
        {teams.map((team) => (
          <Card key={team.id}>
            <CardHeader>
              <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
                <div className="flex-1">
                  <CardTitle className="flex items-center text-lg">
                    <Users className="h-5 w-5 mr-2" />
                    {team.name}
                  </CardTitle>
                  <CardDescription>
                    Created {team.createdAt?.toDate?.()?.toLocaleDateString() || "Recently"}
                  </CardDescription>
                </div>
                <Badge variant={team.status === "active" ? "default" : "secondary"}>{team.status}</Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                <div>
                  <h4 className="font-medium mb-2">Team Members</h4>
                  <ul className="text-sm text-muted-foreground space-y-1">
                    {team.members?.map((member, index) => (
                      <li key={index}>• {member}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h4 className="font-medium mb-2">Houses Assigned</h4>
                  <p className="text-2xl font-bold text-blue-600">{team.housesAssigned}</p>
                </div>
                <div>
                  <h4 className="font-medium mb-2">Completion Rate</h4>
                  <p className="text-2xl font-bold text-green-600">
                    {team.housesAssigned > 0 ? Math.round((team.housesCompleted / team.housesAssigned) * 100) : 0}%
                  </p>
                  <p className="text-sm text-muted-foreground">{team.housesCompleted} completed</p>
                </div>
              </div>

              {team.loginCredentials && (
                <div className="mb-4 p-3 bg-blue-50 rounded-lg">
                  <h4 className="font-medium mb-2 text-blue-900">Login Credentials</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
                    <div>
                      <span className="text-blue-700">Email: </span>
                      <span className="font-mono">{team.loginCredentials.email}</span>
                    </div>
                    <div>
                      <span className="text-blue-700">Password: </span>
                      <span className="font-mono">{team.loginCredentials.password}</span>
                    </div>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setOpenTeamId(openTeamId === team.id ? null : team.id)}
                >
                  <Eye className="h-4 w-4 mr-2" />
                  {openTeamId === team.id ? "Hide Details" : "View Details"}
                </Button>

                <Button variant="outline" size="sm" onClick={() => handleToggleStatus(team.id, team.status)}>
                  <Edit className="h-4 w-4 mr-2" />
                  {team.status === "active" ? "Deactivate" : "Activate"}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleDeleteTeam(team.id)}
                  className="text-red-600 hover:text-red-700"
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  Delete
                </Button>
              </div>
              {openTeamId === team.id && (
                <div className="mt-4 p-4 border rounded-lg bg-gray-50">
                  <div className="flex justify-between items-center mb-3">
                    <h4 className="text-lg font-semibold">Team Details</h4>
                    <button
                      onClick={() => setOpenTeamId(null)}
                      className="text-red-600 font-bold text-xl leading-none"
                    >
                      ×
                    </button>
                  </div>

                  <div className="space-y-2 text-sm">
                    <p><strong>Team Name:</strong> {team.name}</p>
                    <p><strong>Members:</strong> {team.members.join(", ")}</p>

                    <p><strong>Email:</strong> {team.loginCredentials?.email || "No Email"}</p>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        team.loginCredentials?.email &&
                        copyToClipboard(team.loginCredentials.email)
                      }
                      className="mb-2"
                    >
                      Copy Email
                    </Button>

                    <p><strong>Password:</strong> {team.loginCredentials?.password || "No Password"}</p>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        team.loginCredentials?.password &&
                        copyToClipboard(team.loginCredentials.password)
                      }
                    >
                      Copy Password
                    </Button>
                  </div>
                </div>
              )}

            </CardContent>
          </Card>
        ))}

        {teams.length === 0 && (
          <Card>
            <CardContent className="text-center py-8">
              <Users className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium mb-2">No Teams Created</h3>
              <p className="text-muted-foreground mb-4">Create your first vaccination team to begin</p>
              <Button onClick={() => setIsCreateDialogOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Create First Team
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}