"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { MapPin, Navigation, Phone, Clock, Loader2, Users, CheckCircle, Home } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { useAuth } from "@/components/auth-provider"
import { createVaccinationRequest, getHouseAllocations, getFamilyMembers } from "@/lib/firebase-utils"
import type { Location, GPSOptions, VaccinationRequest, FamilyMember } from "@/lib/types"

export function LocationRequest() {
  const { toast } = useToast()
  const { user } = useAuth()
  const [location, setLocation] = useState<Location | null>(null)
  const [isGettingLocation, setIsGettingLocation] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [assignedTeam, setAssignedTeam] = useState<{ teamId: string, teamName: string } | null>(null)
  const [familyMembers, setFamilyMembers] = useState<FamilyMember[]>([])
  const [requestForm, setRequestForm] = useState({
    houseNumber: "",
    address: "",
    phone: "",
    familyMembers: "",
    notes: "",
    urgency: "normal",
  })

  useEffect(() => {
    loadFamilyMembers()
  }, [user])

  // Auto-assign team based on house number
  useEffect(() => {
    if (requestForm.houseNumber) {
      findAssignedTeam(requestForm.houseNumber)
    }
  }, [requestForm.houseNumber])

  const loadFamilyMembers = async () => {
    try {
      if (user?.uid) {
        const members = await getFamilyMembers(user.uid)
        setFamilyMembers(members as FamilyMember[])
      }
    } catch (error) {
      console.error("Error loading family members:", error)
    }
  }

  const findAssignedTeam = async (houseNum: string) => {
    try {
      const allocations = await getHouseAllocations()
      const targetHouse = parseInt(houseNum)

      if (isNaN(targetHouse)) {
        setAssignedTeam(null)
        return
      }

      // Find allocation that contains this house number
      const matchingAllocation = allocations.find((allocation: any) => {
        const [start, end] = allocation.houseRange.split('-').map(Number)
        return targetHouse >= start && targetHouse <= end
      }) as any

      if (matchingAllocation) {
        setAssignedTeam({
          teamId: (matchingAllocation as any).teamId,
          teamName: (matchingAllocation as any).teamName
        })

        toast({
          title: "Team Assignment Found",
          description: `Your house is assigned to ${(matchingAllocation as any).teamName}`,
        })
      } else {
        setAssignedTeam(null)
        toast({
          title: "No Team Assignment",
          description: "No team is currently assigned to your house number. Your request will be reviewed manually.",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error("Error finding assigned team:", error)
      setAssignedTeam(null)
    }
  }

  const getCurrentLocation = () => {
    if (!navigator.geolocation) {
      toast({
        title: "GPS Not Available",
        description: "Your device doesn't support GPS location services. Please provide detailed address information below.",
        variant: "destructive",
      })
      return
    }

    setIsGettingLocation(true)

    toast({
      title: "Getting GPS Location",
      description: "Please allow location access for precise coordinates...",
    })

    const options: GPSOptions = {
      enableHighAccuracy: true,
      timeout: 15000, // Increased timeout for better reliability
      maximumAge: 300000, // 5 minutes
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const newLocation = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          accuracy: position.coords.accuracy,
        }

        setLocation(newLocation)
        setIsGettingLocation(false)

        toast({
          title: "GPS Location Captured Successfully",
          description: `Coordinates: ${newLocation.lat.toFixed(6)}, ${newLocation.lng.toFixed(6)} (±${newLocation.accuracy?.toFixed(0)}m accuracy)`,
        })
      },
      (error) => {
        setIsGettingLocation(false)
        let errorTitle = "GPS Location Failed"
        let errorMessage = "Please provide detailed address information below. Teams will use your address to navigate."

        switch (error.code) {
          case error.PERMISSION_DENIED:
            errorTitle = "Location Permission Denied"
            errorMessage = "Please enable location access in your browser settings or provide detailed address below. Your address will be shared with vaccination teams."
            break
          case error.POSITION_UNAVAILABLE:
            errorTitle = "GPS Signal Unavailable"
            errorMessage = "GPS signal is weak or unavailable. Please ensure you're not indoors or provide detailed address below."
            break
          case error.TIMEOUT:
            errorTitle = "GPS Timeout"
            errorMessage = "GPS location request timed out. Please try again or provide detailed address below."
            break
          default:
            errorTitle = "GPS Error"
            errorMessage = "Unable to get GPS location. Please provide detailed address with landmarks below."
        }

        toast({
          title: errorTitle,
          description: errorMessage,
          variant: "destructive",
        })

        // Focus on address field as fallback
        setTimeout(() => {
          const addressField = document.getElementById('address')
          if (addressField) {
            addressField.focus()
          }
        }, 100)
      },
      options
    )
  }

  const handleSubmitRequest = async () => {
    // Enhanced validation
    if (!requestForm.houseNumber) {
      toast({
        title: "House Number Required",
        description: "Please provide your house number for team assignment",
        variant: "destructive",
      })
      return
    }

    if (!requestForm.address) {
      toast({
        title: "Address Required",
        description: "Please provide your complete address. This is required even if GPS coordinates are available.",
        variant: "destructive",
      })
      return
    }

    if (!requestForm.phone) {
      toast({
        title: "Phone Number Required",
        description: "Please provide a contact number",
        variant: "destructive",
      })
      return
    }

    //  Check if user has at least one eligible child (0–60 months)
    const eligibleChildren = familyMembers.filter(
      (member) => member.ageInMonths <= 60 && member.vaccinationStatus !== "complete"
    )

    if (eligibleChildren.length === 0) {
      toast({
        title: "No Eligible Children Found",
        description: "Please add your children (under 60 months) before requesting vaccination.",
        variant: "destructive",
      })
      return
    }
    setIsSubmitting(true)
    try {
      // Prepare family members data for request
      const eligibleChildren = familyMembers.filter(member =>
        member.ageInMonths <= 60 && member.vaccinationStatus !== 'complete'
      )

      // Enhanced request data with better location handling
      const requestData = {
        citizenId: user?.uid || "",
        citizenName: user?.name || "",
        phone: requestForm.phone || "",
        houseNumber: requestForm.houseNumber || "",
        address: requestForm.address || "",
        // Enhanced location data - always include both if GPS is available
        location: location ? {
          lat: location.lat,
          lng: location.lng,
          accuracy: location.accuracy || 0,
          // Additional metadata for teams/supervisors
          hasGPS: true,
          capturedAt: new Date().toISOString(),
          coordinateString: `${location.lat.toFixed(6)}, ${location.lng.toFixed(6)}`
        } : {
          hasGPS: false,
          fallbackReason: "GPS unavailable - using manual address"
        },
        familyMembers: eligibleChildren.map(member => ({
          name: member.name || "",
          age: member.age || 0,
          ageInMonths: member.ageInMonths || 0
        })),
        urgency: requestForm.urgency as "normal" | "urgent" | "emergency",
        notes: requestForm.notes || "",
        status: "pending",
        // Enhanced routing logic
        assignedTeamId: assignedTeam?.teamId || null,
        assignedTeamName: assignedTeam?.teamName || null,
        routedTo: assignedTeam ? "team" : "supervisor",
        // Additional metadata for teams/supervisors
        locationMethod: location ? "GPS" : "Manual Address",
        hasAccurateCoordinates: !!location,
      }

      await createVaccinationRequest(requestData)

      const successMessage = location
        ? `Request submitted with GPS coordinates (${location.lat.toFixed(4)}, ${location.lng.toFixed(4)}) and address details.`
        : "Request submitted with address details. Teams will navigate using your provided address."

      toast({
        title: "Request Submitted Successfully",
        description: assignedTeam
          ? `${successMessage} Sent to ${assignedTeam.teamName}.`
          : `${successMessage} Will be reviewed and assigned to a team.`,
      })

      // Reset form
      setRequestForm({
        houseNumber: "",
        address: "",
        phone: "",
        familyMembers: "",
        notes: "",
        urgency: "normal",
      })
      setLocation(null)
      setAssignedTeam(null)
    } catch (error) {
      console.error("Error submitting request:", error)
      toast({
        title: "Submission Failed",
        description: "Failed to submit request. Please check your internet connection and try again.",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const eligibleChildren = familyMembers.filter(member =>
    member.ageInMonths <= 60 && member.vaccinationStatus !== 'complete'
  )

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Request Vaccination Service</h2>
        <p className="text-muted-foreground">Request vaccination for yourself and eligible family members</p>
      </div>

      {/* Team Assignment Status */}
      {assignedTeam && (
        <Alert>
          <CheckCircle className="h-4 w-4" />
          <AlertDescription>
            <strong>Team Assignment:</strong> Your house number {requestForm.houseNumber} is assigned to <strong>{assignedTeam.teamName}</strong>.
            Your request will be sent directly to them.
          </AlertDescription>
        </Alert>
      )}

      {/* House Number & Team Assignment */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Home className="h-5 w-5 mr-2" />
            House Information
          </CardTitle>
          <CardDescription>Enter your house number to find your assigned vaccination team</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="houseNumber">House Number *</Label>
            <Input
              id="houseNumber"
              type="number"
              placeholder="Enter your house number"
              value={requestForm.houseNumber}
              onChange={(e) => setRequestForm({ ...requestForm, houseNumber: e.target.value })}
            />
            <p className="text-sm text-muted-foreground">
              Your house number helps us route your request to the correct vaccination team
            </p>
          </div>

          {assignedTeam && (
            <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
              <div className="flex items-center space-x-2">
                <CheckCircle className="h-5 w-5 text-green-600" />
                <div>
                  <p className="font-medium text-green-900">Team Found</p>
                  <p className="text-sm text-green-700">
                    {assignedTeam.teamName} is assigned to your area
                  </p>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Location Information */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <MapPin className="h-5 w-5 mr-2" />
            Location Information
          </CardTitle>
          <CardDescription>Share your precise location so vaccination teams can reach you easily</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* GPS Location Section */}
          <div className="p-4 border rounded-lg bg-gradient-to-r from-blue-50 to-green-50">
            <div className="flex flex-col space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-medium text-blue-900">GPS Location (Recommended)</h4>
                  <p className="text-sm text-blue-700">
                    {location
                      ? "GPS coordinates captured successfully"
                      : "Get your exact coordinates for precise navigation"
                    }
                  </p>
                </div>
                <Button
                  onClick={getCurrentLocation}
                  disabled={isGettingLocation}
                  className="flex items-center"
                  variant={location ? "outline" : "default"}
                >
                  <Navigation className="h-4 w-4 mr-2" />
                  {isGettingLocation ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Getting GPS...
                    </>
                  ) : location ? (
                    "Update GPS"
                  ) : (
                    "Get GPS Location"
                  )}
                </Button>
              </div>

              {location && (
                <div className="bg-white p-3 rounded-lg border border-green-200">
                  <div className="flex items-center space-x-2 text-green-600 mb-2">
                    <CheckCircle className="h-4 w-4" />
                    <span className="font-medium">GPS Coordinates Captured</span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2 text-sm">
                    <div>
                      <span className="text-muted-foreground">Latitude:</span>
                      <p className="font-mono">{location.lat.toFixed(6)}</p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Longitude:</span>
                      <p className="font-mono">{location.lng.toFixed(6)}</p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Accuracy:</span>
                      <p className="font-mono">±{location.accuracy?.toFixed(0) || 'N/A'}m</p>
                    </div>
                  </div>
                  <p className="text-xs text-green-600 mt-2">
                    📍 Teams and supervisors will receive these exact coordinates
                  </p>
                </div>
              )}

              {!location && (
                <Alert>
                  <MapPin className="h-4 w-4" />
                  <AlertDescription>
                    <strong>GPS Benefits:</strong> Exact coordinates help vaccination teams locate you quickly and accurately.
                    If GPS is unavailable, detailed address information below is essential.
                  </AlertDescription>
                </Alert>
              )}
            </div>
          </div>

          {/* Manual Address Section */}
          <div className="space-y-4">
            <div className="flex items-center space-x-2">
              <Home className="h-4 w-4 text-muted-foreground" />
              <Label htmlFor="address" className="font-medium">Complete Address *</Label>
              <span className="text-xs text-muted-foreground">(Always required as backup)</span>
            </div>
            <Textarea
              id="address"
              placeholder="Enter your complete address with landmarks and directions...\n\nExample:\nHouse 123, ABC Street, Near XYZ Mosque\nBehind the main market, Blue gate\nLandmark: Green pharmacy on the corner"
              value={requestForm.address}
              onChange={(e) => setRequestForm({ ...requestForm, address: e.target.value })}
              className="min-h-[120px]"
            />
            <div className="flex items-start space-x-2 text-sm text-amber-600 bg-amber-50 p-3 rounded-lg">
              <Navigation className="h-4 w-4 mt-0.5" />
              <div>
                <p className="font-medium">Address Guidelines:</p>
                <ul className="list-disc list-inside text-xs space-y-1 mt-1">
                  <li>Include nearby landmarks (mosque, school, market)</li>
                  <li>Mention house color or distinctive features</li>
                  <li>Add turn-by-turn directions if needed</li>
                  <li>This serves as backup if GPS fails</li>
                </ul>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Contact & Family Information */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Users className="h-5 w-5 mr-2" />
            Contact & Family Information
          </CardTitle>
          <CardDescription>Help us prepare for your vaccination visit</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="phone">Phone Number *</Label>
              <Input
                id="phone"
                type="tel"
                placeholder="Enter your phone number"
                value={requestForm.phone}
                onChange={(e) => setRequestForm({ ...requestForm, phone: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="familyMembers">Total Family Members</Label>
              <Input
                id="familyMembers"
                type="number"
                placeholder="How many people need vaccination?"
                value={requestForm.familyMembers}
                onChange={(e) => setRequestForm({ ...requestForm, familyMembers: e.target.value })}
              />
            </div>
          </div>

          {/* Family Members Summary */}
          {familyMembers.length > 0 && (
            <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <h4 className="font-medium mb-2">Eligible Family Members</h4>
              <p className="text-sm text-muted-foreground mb-3">
                Children under 60 months who need vaccination:
              </p>
              {eligibleChildren.length > 0 ? (
                <div className="space-y-2">
                  {eligibleChildren.map((member, index) => (
                    <div key={member.id || index} className="flex items-center justify-between text-sm">
                      <span>{member.name} ({member.ageInMonths} months)</span>
                      <span className="text-blue-600">{member.vaccinationStatus}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-gray-600">All your family members are either over 60 months or fully vaccinated</p>
              )}
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="notes">Additional Notes</Label>
            <Textarea
              id="notes"
              placeholder="Any special instructions or health concerns..."
              value={requestForm.notes}
              onChange={(e) => setRequestForm({ ...requestForm, notes: e.target.value })}
            />
          </div>
        </CardContent>
      </Card>

      {/* Request Priority */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Clock className="h-5 w-5 mr-2" />
            Request Priority
          </CardTitle>
          <CardDescription>Let us know if this is urgent</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Button
              variant={requestForm.urgency === "normal" ? "default" : "outline"}
              onClick={() => setRequestForm({ ...requestForm, urgency: "normal" })}
              className="h-20 py-3 flex flex-col items-center justify-center leading-tight bg-green-100 text-green-700 hover:bg-green-200"
            >
              <Clock className="h-5 w-5 mb-1" />
              <span className="text-sm">Normal</span>
              <span className="text-[10px]">Within 3 days</span>
            </Button>

            <Button
              variant={requestForm.urgency === "urgent" ? "default" : "outline"}
              onClick={() => setRequestForm({ ...requestForm, urgency: "urgent" })}
              className="h-20 py-3 flex flex-col items-center justify-center leading-tight bg-orange-100 text-orange-700 hover:bg-orange-200"
            >
              <Clock className="h-5 w-5 mb-1" />
              <span className="text-sm">Urgent</span>
              <span className="text-[10px]">Within 24 hours</span>
            </Button>

            <Button
              variant={requestForm.urgency === "emergency" ? "default" : "outline"}
              onClick={() => setRequestForm({ ...requestForm, urgency: "emergency" })}
              className="h-20 py-3 flex flex-col items-center justify-center leading-tight bg-red-100 text-red-700 hover:bg-red-200"
            >
              <Phone className="h-5 w-5 mb-1" />
              <span className="text-sm">Emergency</span>
              <span className="text-[10px]">Immediate</span>
            </Button>


          </div>
        </CardContent>
      </Card>

      {/* Submit Button */}
      <Card>
        <CardContent className="p-6">
          {/* Location Status Summary */}
          <div className="mb-4 p-3 bg-gray-50 rounded-lg">
            <h4 className="font-medium mb-2">📍 Location Summary</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
              <div className="flex items-center space-x-2">
                {location ? (
                  <>
                    <CheckCircle className="h-4 w-4 text-green-600" />
                    <span className="text-green-700">GPS: {location.lat.toFixed(4)}, {location.lng.toFixed(4)}</span>
                  </>
                ) : (
                  <>
                    <MapPin className="h-4 w-4 text-amber-600" />
                    <span className="text-amber-700">GPS: Not available</span>
                  </>
                )}
              </div>
              <div className="flex items-center space-x-2">
                {requestForm.address ? (
                  <>
                    <CheckCircle className="h-4 w-4 text-green-600" />
                    <span className="text-green-700">Address: Provided</span>
                  </>
                ) : (
                  <>
                    <Home className="h-4 w-4 text-red-600" />
                    <span className="text-red-700">Address: Required</span>
                  </>
                )}
              </div>
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              {location && requestForm.address
                ? "✅ Teams will receive both GPS coordinates and address details for optimal navigation."
                : location
                  ? "⚠️ GPS available but address is still required as backup."
                  : requestForm.address
                    ? "✅ Address provided. Teams will navigate using your address details."
                    : "❌ Please provide address information for team navigation."
              }
            </p>
          </div>

          <Button
            onClick={handleSubmitRequest}
            className="w-full polio-glow"
            size="lg"
            disabled={isSubmitting || !requestForm.address}
          >
            {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Submit Vaccination Request
          </Button>

          <div className="text-sm text-muted-foreground text-center mt-3 space-y-1">
            <p className="font-medium">
              {assignedTeam
                ? `📤 Request will be sent to ${assignedTeam.teamName}`
                : "📋 Request will be reviewed and assigned to a team"
              }
            </p>
            <p className="text-xs">
              {location
                ? `🎯 Including GPS coordinates: ${location.lat.toFixed(6)}, ${location.lng.toFixed(6)}`
                : "📍 Using address for navigation"
              }
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}