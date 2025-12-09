"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { CheckCircle, XCircle, Clock, Home, Users, Loader2 } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { useAuth } from "@/components/auth-provider"
import { getHouseVisits, updateHouseVisit } from "@/lib/firebase-utils"

interface HouseVisit {
  id: string
  houseNumber: string
  address: string
  residents: number
  status: "pending" | "visited" | "refused" | "no-residents"
  visitTime?: string
  notes?: string
  vaccinationsGiven?: number
  teamId: string
}

export function HouseVisitTracker() {
  const { toast } = useToast()
  const { user } = useAuth()
  const [visits, setVisits] = useState<HouseVisit[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedVisit, setSelectedVisit] = useState<HouseVisit | null>(null)
  const [visitNotes, setVisitNotes] = useState("")
  const [visitStatus, setVisitStatus] = useState("")
  const [vaccinationsGiven, setVaccinationsGiven] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    if (user?.teamId) {
      loadHouseVisits()
    }
  }, [user])

  const loadHouseVisits = async () => {
    try {
      const visitsData = await getHouseVisits(user?.teamId)
      setVisits(visitsData as any)
      setLoading(false)
    } catch (error) {
      console.error("Error loading house visits:", error)
      setLoading(false)
    }
  }

  const handleUpdateVisit = async () => {
    if (!selectedVisit || !visitStatus) {
      toast({
        title: "Missing Information",
        description: "Please select a status",
        variant: "destructive",
      })
      return
    }

    setIsSubmitting(true)

    try {
      await updateHouseVisit(selectedVisit.id, {
        status: visitStatus,
        visitTime: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        notes: visitNotes,
        vaccinationsGiven: Number.parseInt(vaccinationsGiven) || 0,
      })

      setSelectedVisit(null)
      setVisitNotes("")
      setVisitStatus("")
      setVaccinationsGiven("")
      await loadHouseVisits()

      toast({
        title: "Visit Updated",
        description: "House visit status has been updated successfully",
      })
    } catch (error) {
      toast({
        title: "Update Failed",
        description: "Unable to update house visit",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "visited":
        return <CheckCircle className="h-4 w-4 text-green-600" />
      case "refused":
        return <XCircle className="h-4 w-4 text-red-600" />
      case "no-residents":
        return <Home className="h-4 w-4 text-gray-600" />
      default:
        return <Clock className="h-4 w-4 text-orange-600" />
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "visited":
        return "default"
      case "refused":
        return "destructive"
      case "no-residents":
        return "secondary"
      default:
        return "outline"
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
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">House Visit Tracker</h2>
        <p className="text-muted-foreground">Track and update house visit status</p>
      </div>

      {/* Visit Summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <CheckCircle className="h-5 w-5 text-green-600" />
              <div>
                <p className="text-2xl font-bold">{visits.filter((v) => v.status === "visited").length}</p>
                <p className="text-xs text-muted-foreground">Visited</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Clock className="h-5 w-5 text-orange-600" />
              <div>
                <p className="text-2xl font-bold">{visits.filter((v) => v.status === "pending").length}</p>
                <p className="text-xs text-muted-foreground">Pending</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <XCircle className="h-5 w-5 text-red-600" />
              <div>
                <p className="text-2xl font-bold">{visits.filter((v) => v.status === "refused").length}</p>
                <p className="text-xs text-muted-foreground">Refused</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Users className="h-5 w-5 text-blue-600" />
              <div>
                <p className="text-2xl font-bold">
                  {visits.reduce((sum, visit) => sum + (visit.vaccinationsGiven || 0), 0)}
                </p>
                <p className="text-xs text-muted-foreground">Vaccinations</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* House Visits List */}
      {visits.length > 0 ? (
        <div className="grid gap-4">
          {visits.map((visit) => (
          <Card key={visit.id}>
            <CardContent className="p-4">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="flex items-center space-x-4">
                  <div className="flex items-center justify-center w-12 h-12 bg-blue-100 rounded-lg">
                    <Home className="h-6 w-6 text-blue-600" />
                  </div>
                  <div>
                    <h3 className="font-semibold">House #{visit.houseNumber}</h3>
                    <p className="text-sm text-muted-foreground">{visit.address}</p>
                    <p className="text-sm text-muted-foreground">{visit.residents} residents</p>
                    {visit.visitTime && <p className="text-sm text-muted-foreground">Visited at {visit.visitTime}</p>}
                  </div>
                </div>
                <div className="flex items-center space-x-3 w-full sm:w-auto">
                  <div className="flex items-center space-x-2">
                    {getStatusIcon(visit.status)}
                    <Badge variant={getStatusColor(visit.status)} className="flex-1 sm:flex-none justify-center">
                      {visit.status.replace("-", " ")}
                    </Badge>
                  </div>
                  {visit.status === "pending" && (
                    <Button size="sm" onClick={() => setSelectedVisit(visit)} className="flex-1 sm:flex-none">
                      Update
                    </Button>
                  )}
                </div>
              </div>

              {visit.notes && (
                <div className="mt-3 p-3 bg-gray-50 rounded-lg">
                  <p className="text-sm">{visit.notes}</p>
                  {visit.vaccinationsGiven !== undefined && (
                    <p className="text-sm font-medium mt-1">Vaccinations given: {visit.vaccinationsGiven}</p>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        ))}
        </div>
      ) : (
        <Card>
          <CardContent className="text-center py-12">
            <div className="mx-auto w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mb-4">
              <Home className="h-12 w-12 text-gray-400" />
            </div>
            <h3 className="text-lg font-medium mb-2">No House Visits Assigned</h3>
            <p className="text-muted-foreground mb-4">
              House visits will appear here when assigned by supervisor
            </p>
            <p className="text-sm text-muted-foreground">
              Contact your supervisor if you believe there should be visits assigned to your team.
            </p>
          </CardContent>
        </Card>
      )}

      {/* Update Visit Dialog */}
      {selectedVisit && (
        <Card className="border-2 border-blue-200">
          <CardHeader>
            <CardTitle>Update House Visit</CardTitle>
            <CardDescription>Update status for House #{selectedVisit.houseNumber}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="status">Visit Status</Label>
              <Select value={visitStatus} onValueChange={setVisitStatus}>
                <SelectTrigger>
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="visited">Visited - Vaccinations Given</SelectItem>
                  <SelectItem value="refused">Refused Vaccination</SelectItem>
                  <SelectItem value="no-residents">No Residents Present</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {visitStatus === "visited" && (
              <div className="space-y-2">
                <Label htmlFor="vaccinations">Number of Vaccinations Given</Label>
                <Select value={vaccinationsGiven} onValueChange={setVaccinationsGiven}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select count" />
                  </SelectTrigger>
                  <SelectContent>
                    {Array.from({ length: selectedVisit.residents + 1 }, (_, i) => (
                      <SelectItem key={i} value={i.toString()}>
                        {i}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="notes">Notes (Optional)</Label>
              <Textarea
                id="notes"
                placeholder="Add any relevant notes about the visit..."
                value={visitNotes}
                onChange={(e) => setVisitNotes(e.target.value)}
              />
            </div>

            <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-2">
              <Button onClick={handleUpdateVisit} disabled={isSubmitting} className="flex-1">
                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Update Visit
              </Button>
              <Button variant="outline" onClick={() => setSelectedVisit(null)} className="flex-1">
                Cancel
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
