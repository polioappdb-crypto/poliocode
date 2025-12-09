"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Search, MapPin, Phone, Users, Clock, AlertTriangle, CheckCircle, Eye, MessageSquare, Home } from "lucide-react"
import { useRealtimeVaccinationRequests } from "@/lib/realtime-hooks"
import { updateVaccinationRequest } from "@/lib/firebase-utils"
import { useToast } from "@/hooks/use-toast"
import { useAuth } from "@/components/auth-provider"
import type { VaccinationRequest } from "@/lib/types"

export function WorkerTracker() {
  const { toast } = useToast()
  const { user } = useAuth()
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedRequest, setSelectedRequest] = useState<VaccinationRequest | null>(null)
  const [isUpdating, setIsUpdating] = useState(false)

  // Get team ID for requests
  const teamSession = localStorage.getItem('teamSession')
  const teamData = teamSession ? JSON.parse(teamSession) : null
  const teamId = teamData?.id || user?.teamId

  // Get vaccination requests assigned to this team
  const { requests: teamRequests, loading, error } = useRealtimeVaccinationRequests(teamId)

  const filteredRequests = teamRequests.filter(
    (request) =>
      request.citizenName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      request.houseNumber.includes(searchTerm) ||
      request.phone.includes(searchTerm)
  )

  const handleUpdateStatus = async (requestId: string, newStatus: string) => {
    setIsUpdating(true)
    try {
      await updateVaccinationRequest(requestId, {
        status: newStatus,
      })

      toast({
        title: "Request Updated",
        description: `Request status updated to ${newStatus}`,
      })
    } catch (error) {
      console.error("Error updating request:", error)
      toast({
        title: "Update Failed",
        description: "Failed to update request status",
        variant: "destructive",
      })
    } finally {
      setIsUpdating(false)
    }
  }

  const getUrgencyColor = (urgency: string) => {
    switch (urgency) {
      case "emergency":
        return "destructive"
      case "urgent":
        return "secondary"
      default:
        return "outline"
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed":
        return "default"
      case "in-progress":
        return "secondary"
      default:
        return "outline"
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-600 mx-auto"></div>
          <p className="text-muted-foreground mt-2">Loading requests...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-center">
          <AlertTriangle className="h-8 w-8 text-red-500 mx-auto mb-2" />
          <p className="text-muted-foreground">Error loading requests: {error}</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      <div>
        <h2 className="text-xl sm:text-2xl font-bold">Team Vaccination Requests</h2>
        <p className="text-sm sm:text-base text-muted-foreground">
          Citizen requests assigned to your team for home vaccination
        </p>
      </div>

      {/* Search */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Search className="h-5 w-5 mr-2" />
            Search Requests
          </CardTitle>
          <CardDescription>Find requests by citizen name, house number, or phone</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center space-x-2">
            <Search className="h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by name, house number, or phone..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="flex-1"
            />
          </div>
        </CardContent>
      </Card>

      {/* Request Statistics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs sm:text-sm font-medium">Total Requests</CardTitle>
            <Eye className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-lg sm:text-2xl font-bold">{teamRequests.length}</div>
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
              {teamRequests.filter(r => r.status === "pending").length}
            </div>
            <p className="text-xs text-muted-foreground">Need attention</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs sm:text-sm font-medium">In Progress</CardTitle>
            <AlertTriangle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-lg sm:text-2xl font-bold text-blue-600">
              {teamRequests.filter(r => r.status === "in-progress").length}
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
              {teamRequests.filter(r => r.status === "completed").length}
            </div>
            <p className="text-xs text-muted-foreground">Successfully handled</p>
          </CardContent>
        </Card>
      </div>

      {/* Requests List */}
      {filteredRequests.length > 0 ? (
        <div className="grid gap-4">
          {filteredRequests.map((request) => (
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
                        <Badge variant={getUrgencyColor(request.urgency)}>
                          {request.urgency}
                        </Badge>
                        <Badge variant={getStatusColor(request.status)}>
                          {request.status}
                        </Badge>
                      </div>
                      
                      <div className="space-y-1 text-sm text-muted-foreground">
                        <div className="flex items-center space-x-2">
                          <MapPin className="h-4 w-4" />
                          <span>House {request.houseNumber} - {request.address}</span>
                        </div>
                        <div className="flex items-center space-x-2">
                          <Phone className="h-4 w-4" />
                          <span>{request.phone}</span>
                        </div>
                        <div className="flex items-center space-x-2">
                          <Users className="h-4 w-4" />
                          <span>{request.familyMembers.length} family members need vaccination</span>
                        </div>
                        {request.notes && (
                          <div className="flex items-start space-x-2">
                            <MessageSquare className="h-4 w-4 mt-0.5" />
                            <span>{request.notes}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-2 w-full lg:w-auto">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setSelectedRequest(request)}
                      className="flex-1 lg:flex-none"
                    >
                      <Eye className="h-4 w-4 mr-2" />
                      View Details
                    </Button>
                    {request.status === "pending" && (
                      <Button
                        size="sm"
                        onClick={() => handleUpdateStatus(request.id, "in-progress")}
                        disabled={isUpdating}
                        className="flex-1 lg:flex-none"
                      >
                        Start Visit
                      </Button>
                    )}
                    {request.status === "in-progress" && (
                      <Button
                        size="sm"
                        onClick={() => handleUpdateStatus(request.id, "completed")}
                        disabled={isUpdating}
                        className="flex-1 lg:flex-none"
                      >
                        Complete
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
              {searchTerm 
                ? "No requests match your search criteria." 
                : "There are no vaccination requests assigned to your team at this time."
              }
            </p>
            {searchTerm && (
              <Button variant="outline" onClick={() => setSearchTerm("")}>
                Clear Search
              </Button>
            )}
            {!searchTerm && (
              <p className="text-sm text-muted-foreground">
                Citizen vaccination requests will appear here when they are routed to your team.
              </p>
            )}
          </CardContent>
        </Card>
      )}

      {/* Request Details Modal (simplified inline version) */}
      {selectedRequest && (
        <Card className="border-2 border-green-200">
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span>Request Details: {selectedRequest.citizenName}</span>
              <Button variant="outline" size="sm" onClick={() => setSelectedRequest(null)}>
                Close
              </Button>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <h4 className="font-medium mb-2">Contact Information</h4>
                <div className="space-y-1 text-sm">
                  <p><strong>Name:</strong> {selectedRequest.citizenName}</p>
                  <p><strong>Phone:</strong> {selectedRequest.phone}</p>
                  <p><strong>House Number:</strong> {selectedRequest.houseNumber}</p>
                  <p><strong>Address:</strong> {selectedRequest.address}</p>
                </div>
              </div>
              
              <div>
                <h4 className="font-medium mb-2">Request Details</h4>
                <div className="space-y-1 text-sm">
                  <p><strong>Urgency:</strong> {selectedRequest.urgency}</p>
                  <p><strong>Status:</strong> {selectedRequest.status}</p>
                  <p><strong>Family Members:</strong> {selectedRequest.familyMembers.length}</p>
                  <p><strong>Team:</strong> {selectedRequest.assignedTeamName || "Your Team"}</p>
                </div>
              </div>
            </div>

            {selectedRequest.familyMembers.length > 0 && (
              <div>
                <h4 className="font-medium mb-2">Family Members to Vaccinate</h4>
                <div className="space-y-2">
                  {selectedRequest.familyMembers.map((member, index) => (
                    <div key={index} className="flex justify-between text-sm p-2 bg-gray-50 rounded">
                      <span>{member.name}</span>
                      <span>{member.ageInMonths} months old</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {selectedRequest.notes && (
              <div>
                <h4 className="font-medium mb-2">Additional Notes</h4>
                <p className="text-sm bg-gray-50 p-3 rounded">{selectedRequest.notes}</p>
              </div>
            )}

            {/* Enhanced Location Information Display */}
            <div>
              <h4 className="font-medium mb-2">📍 Navigation Information</h4>
              <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                {selectedRequest.location?.hasGPS ? (
                  <div className="space-y-2">
                    <div className="flex items-center space-x-2">
                      <MapPin className="h-4 w-4 text-green-600" />
                      <span className="font-medium text-green-700">GPS Coordinates Available</span>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                      <div>
                        <p className="text-green-700 font-mono"><strong>Latitude:</strong> {selectedRequest.location.lat.toFixed(6)}</p>
                        <p className="text-green-700 font-mono"><strong>Longitude:</strong> {selectedRequest.location.lng.toFixed(6)}</p>
                        <p className="text-green-700"><strong>Accuracy:</strong> ±{selectedRequest.location.accuracy?.toFixed(0) || 'N/A'}m</p>
                      </div>
                      <div>
                        <p className="text-green-700"><strong>Method:</strong> {selectedRequest.locationMethod || 'GPS'}</p>
                        <p className="text-green-700"><strong>Captured:</strong> {selectedRequest.location.capturedAt ? new Date(selectedRequest.location.capturedAt).toLocaleString() : 'N/A'}</p>
                      </div>
                    </div>
                    <div className="bg-blue-100 p-2 rounded">
                      <p className="text-xs text-blue-800 font-medium">🧭 Pro Tip for Navigation:</p>
                      <p className="text-xs text-blue-700">Copy coordinates: {selectedRequest.location.coordinateString || `${selectedRequest.location.lat.toFixed(6)}, ${selectedRequest.location.lng.toFixed(6)}`}</p>
                      <p className="text-xs text-blue-700">Paste into Google Maps or your navigation app for exact location.</p>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="flex items-center space-x-2">
                      <Home className="h-4 w-4 text-amber-600" />
                      <span className="font-medium text-amber-700">Address-Based Navigation</span>
                    </div>
                    <p className="text-sm text-amber-700">
                      <strong>Method:</strong> {selectedRequest.locationMethod || 'Manual Address'}
                    </p>
                    {selectedRequest.location?.fallbackReason && (
                      <p className="text-sm text-amber-700">
                        <strong>Reason:</strong> {selectedRequest.location.fallbackReason}
                      </p>
                    )}
                    <div className="bg-amber-100 p-2 rounded">
                      <p className="text-xs text-amber-800 font-medium">🗺️ Navigation Instructions:</p>
                      <p className="text-xs text-amber-700">Use the address below and look for mentioned landmarks.</p>
                    </div>
                  </div>
                )}
                
                <div className="mt-3 pt-3 border-t border-green-300">
                  <p className="text-sm text-green-800 font-medium">Full Address & Directions:</p>
                  <div className="text-sm bg-white p-3 rounded border mt-1 whitespace-pre-line">
                    {selectedRequest.address}
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}