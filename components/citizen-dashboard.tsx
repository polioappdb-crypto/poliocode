"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { User, MapPin, Shield, LogOut, Plus, Clock, CheckCircle, Loader2, Users, Calendar, AlertCircle, Navigation } from "lucide-react"
import { useAuth } from "@/components/auth-provider"
import { useRouter } from "next/navigation"
import { NotificationSystem } from "@/components/notification-system"
import { LocationRequest } from "@/components/location-request"
import { FamilyManagement } from "@/components/family-management"
import { FamilyMemberForm } from "@/components/family-member-form"
import { getVaccinationRecords } from "@/lib/firebase-utils"
import { useRealtimeFamilyMembers } from "@/lib/realtime-hooks"
import { updateDoc, doc } from "firebase/firestore"
import { db } from "@/lib/firebase"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { toast } from "@/hooks/use-toast"
import type { FamilyMember, Location, GPSOptions } from "@/lib/types"

export function CitizenDashboard() {
  const { user, logout } = useAuth()
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [errorState, setErrorState] = useState<string | null>(null)
  const [retryCount, setRetryCount] = useState(0)
  
  // Vaccination data
  const [vaccinationData, setVaccinationData] = useState({
    status: "pending" as "pending" | "partial" | "complete",
    doses: [] as any[],
    nextDue: null as string | null,
    isComplete: false,
  })
  
  // Use real-time family members hook
  const { familyMembers } = useRealtimeFamilyMembers(user?.uid || "")
  const [location, setLocation] = useState<Location | null>(null)
  const [isGettingLocation, setIsGettingLocation] = useState(false)
  
  // Profile data - Citizens don't need age restriction for themselves
  const [profileData, setProfileData] = useState({
    name: user?.name || "",
    email: user?.email || "",
    phone: "",
    houseNumber: "",
    address: "",
  })

  useEffect(() => {
    if (user) {
      loadUserData()
    }
  }, [user])

  const loadUserData = async (showRetryProgress = false) => {
    try {
      setErrorState(null)
      if (showRetryProgress) {
        toast({
          title: "Refreshing Data...",
          description: "Loading your vaccination information",
        })
      }

      const [vaccinationRecords] = await Promise.all([
        getVaccinationRecords({ userId: user?.uid }),
      ])

      // Process vaccination data
      if (vaccinationRecords.length > 0) {
        const userRecord: any = vaccinationRecords[0]
        setVaccinationData({
          status: userRecord.status || "pending",
          doses: userRecord.doses || [],
          nextDue: userRecord.nextDue,
          isComplete: userRecord.doses?.length >= 3,
        })
      }

      setRetryCount(0)
      setLoading(false)
      
      if (showRetryProgress) {
        toast({
          title: "Success!",
          description: "Vaccination data loaded successfully",
        })
      }
    } catch (error: any) {
      console.error("Error loading user data:", error)
      setErrorState(error?.message || "Failed to load user data")
      setLoading(false)
      
      toast({
        title: "Loading Error",
        description: "Unable to load your data. Please try again.",
        variant: "destructive",
      })
    }
  }

  const handleRetry = () => {
    setRetryCount(prev => prev + 1)
    setLoading(true)
    loadUserData(true)
  }

  const handleLogout = async () => {
    await logout()
    router.push("/")
  }

  // GPS Location handling for citizens
  const getCurrentLocation = () => {
    if (!navigator.geolocation) {
      toast({
        title: "Location Not Supported",
        description: "Your browser doesn't support location services",
        variant: "destructive",
      })
      return
    }

    setIsGettingLocation(true)

    const options: GPSOptions = {
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 300000, // 5 minutes
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const newLocation: Location = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          accuracy: position.coords.accuracy,
        }
        
        setLocation(newLocation)
        setIsGettingLocation(false)
        
        toast({
          title: "Location Updated",
          description: "Your location has been captured successfully",
        })
      },
      (error) => {
        setIsGettingLocation(false)
        let errorMessage = "Unable to get your location"
        
        switch (error.code) {
          case error.PERMISSION_DENIED:
            errorMessage = "Location permission denied. Please enable location access."
            break
          case error.POSITION_UNAVAILABLE:
            errorMessage = "Location information is unavailable."
            break
          case error.TIMEOUT:
            errorMessage = "Location request timed out."
            break
        }
        
        toast({
          title: "Location Error",
          description: errorMessage,
          variant: "destructive",
        })
      },
      options
    )
  }

  const handleUpdateProfile = async () => {
    try {
      await updateDoc(doc(db, "users", user?.uid || ""), {
        name: profileData.name,
        phone: profileData.phone,
        houseNumber: profileData.houseNumber,
        address: profileData.address,
        location: location,
        updatedAt: new Date(),
      })

      toast({
        title: "Profile Updated",
        description: "Your profile has been updated successfully",
      })
    } catch (error) {
      console.error("Error updating profile:", error)
      toast({
        title: "Update Failed",
        description: "Unable to update profile",
        variant: "destructive",
      })
    }
  }

  if (loading) {
    return (
      <div className="bg-polio-subtle">
        <div className="min-h-screen flex items-center justify-center">
          <Card className="w-full max-w-md mx-4">
            <CardContent className="flex flex-col items-center justify-center py-8">
              <div className="relative">
                <Loader2 className="h-12 w-12 animate-spin text-purple-600 mb-4" />
                <div className="absolute inset-0 bg-purple-200 rounded-full animate-pulse opacity-25" />
              </div>
              <h3 className="text-lg font-semibold mb-2">Loading Your Data</h3>
              <p className="text-muted-foreground text-center text-sm">
                {retryCount > 0 ? `Retry attempt ${retryCount}...` : "Please wait while we fetch your vaccination information..."}
              </p>
              <div className="w-full max-w-xs mt-4">
                <div className="bg-gray-200 rounded-full h-2">
                  <div className="bg-purple-600 h-2 rounded-full animate-pulse" style={{width: "70%"}} />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  if (errorState) {
    return (
      <div className="bg-polio-subtle">
        <div className="min-h-screen flex items-center justify-center">
          <Card className="w-full max-w-md mx-4">
            <CardContent className="flex flex-col items-center justify-center py-8">
              <div className="text-center">
                <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
                <h3 className="text-lg font-semibold mb-2">Unable to Load Data</h3>
                <p className="text-muted-foreground mb-6 text-sm">
                  {errorState}
                </p>
                <div className="space-y-3">
                  <Button onClick={handleRetry} className="w-full polio-glow">
                    <Loader2 className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : 'hidden'}`} />
                    Try Again
                  </Button>
                  <Button variant="outline" onClick={handleLogout} className="w-full">
                    <LogOut className="h-4 w-4 mr-2" />
                    Logout
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-polio-subtle">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-white/10 backdrop-blur-md border-b border-white/20 shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16 sm:h-18">
            <div className="flex items-center space-x-3 sm:space-x-4 min-w-0 flex-1">
              <div className="bg-purple-600/20 p-3 rounded-xl backdrop-blur-sm border border-purple-500/20">
                <User className="h-6 w-6 sm:h-7 sm:w-7 text-purple-600" />
              </div>
              <div className="min-w-0 flex-1">
                <h1 className="text-lg sm:text-xl lg:text-2xl font-semibold text-gray-900 truncate">Citizen Dashboard</h1>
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
        <Tabs defaultValue="family" className="space-y-4 sm:space-y-6">
          <div className="sticky top-16 sm:top-18 z-40 bg-polio-subtle/95 backdrop-blur-sm pb-4">
            <TabsList className="grid w-full grid-cols-3 h-auto p-1 glass-effect">
              <TabsTrigger value="family" className="text-xs sm:text-sm py-2 px-1 sm:px-3">
                Family
              </TabsTrigger>
              <TabsTrigger value="request" className="text-xs sm:text-sm py-2 px-1 sm:px-3">
                Request
              </TabsTrigger>
              <TabsTrigger value="profile" className="text-xs sm:text-sm py-2 px-1 sm:px-3">
                Profile
              </TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="family" className="space-y-4 sm:space-y-6 dashboard-content">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold">Family Management</h2>
              <p className="text-sm sm:text-base text-muted-foreground">Manage vaccination records for your children (0-60 months)</p>
            </div>

            {/* Age Validation Alert */}
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                Only children between 0-60 months (5 years) are eligible for the polio vaccination campaign.
                Age validation is applied automatically when adding family members.
              </AlertDescription>
            </Alert>

            {/* Add Family Member Card */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center text-green-600">
                  <Plus className="h-5 w-5 mr-2" />
                  Add Family Member
                </CardTitle>
                <CardDescription>Add children under 5 years (60 months) to track their vaccination status</CardDescription>
              </CardHeader>
              <CardContent>
                <FamilyMemberForm onSuccess={() => {
                  // No need to reload data as real-time hook will update automatically
                  toast({
                    title: "Family Member Added",
                    description: "Family member has been added successfully",
                  })
                }} />
              </CardContent>
            </Card>

            {/* Family Members List */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center text-blue-600">
                    <Users className="h-5 w-5 mr-2" />
                    Family Members
                  </CardTitle>
                  <CardDescription>Children in your family ({familyMembers.length} members)</CardDescription>
                </CardHeader>
                <CardContent>
                  {familyMembers.length > 0 ? (
                    <div className="space-y-3">
                      {familyMembers.map((member: FamilyMember, index: number) => (
                        <div key={member.id || index} className="flex items-center justify-between p-3 border rounded-lg">
                          <div className="flex items-center space-x-3">
                            <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                              <User className="h-4 w-4 text-blue-600" />
                            </div>
                            <div>
                              <p className="font-medium text-sm">{member.name}</p>
                              <p className="text-xs text-muted-foreground">
                                Age: {member.ageInMonths || member.age} months • {member.vaccinationStatus || 'Pending'}
                              </p>
                            </div>
                          </div>
                          <Badge 
                            variant={member.vaccinationStatus === 'complete' ? 'default' : 'secondary'}
                            className="text-xs"
                          >
                            {member.vaccinationStatus || 'Pending'}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-6">
                      <Users className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
                      <p className="text-sm text-muted-foreground mb-2">No family members added yet</p>
                      <p className="text-xs text-muted-foreground">Add your children to track their vaccination progress</p>
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center text-purple-600">
                    <Shield className="h-5 w-5 mr-2" />
                    Family Vaccination Summary
                  </CardTitle>
                  <CardDescription>Overall vaccination progress for your family</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex justify-between">
                      <span className="text-sm">Total Family Members</span>
                      <span className="text-sm font-medium">{familyMembers.length + 1}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm">Children Added</span>
                      <span className="text-sm font-medium">{familyMembers.length}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm">Fully Vaccinated</span>
                      <span className="text-sm font-medium">
                        {familyMembers.filter((m: FamilyMember) => m.vaccinationStatus === 'complete').length + (vaccinationData.isComplete ? 1 : 0)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm">Vaccination Coverage</span>
                      <span className="text-sm font-medium">
                        {familyMembers.length + 1 > 0 
                          ? Math.round(((familyMembers.filter((m: FamilyMember) => m.vaccinationStatus === 'complete').length + (vaccinationData.isComplete ? 1 : 0)) / (familyMembers.length + 1)) * 100)
                          : 0}%
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="request">
            <div className="dashboard-content">
              <LocationRequest />
            </div>
          </TabsContent>

          <TabsContent value="profile" className="space-y-6 dashboard-content">
            <Card className="floating-card">
              <CardHeader>
                <CardTitle>Profile Information</CardTitle>
                <CardDescription>Update your personal details and location</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">Full Name</Label>
                    <Input
                      id="name"
                      value={profileData.name}
                      onChange={(e) => setProfileData({ ...profileData, name: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <Input id="email" type="email" value={profileData.email} disabled className="bg-gray-50" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="phone">Phone Number</Label>
                    <Input
                      id="phone"
                      placeholder="Enter phone number"
                      value={profileData.phone}
                      onChange={(e) => setProfileData({ ...profileData, phone: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="houseNumber">House Number</Label>
                    <Input
                      id="houseNumber"
                      placeholder="Enter house number"
                      value={profileData.houseNumber}
                      onChange={(e) => setProfileData({ ...profileData, houseNumber: e.target.value })}
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="address">Address</Label>
                  <Input
                    id="address"
                    placeholder="Enter your address"
                    value={profileData.address}
                    onChange={(e) => setProfileData({ ...profileData, address: e.target.value })}
                  />
                </div>
                
                {/* Location Section */}
                <div className="space-y-4 pt-4 border-t">
                  <div className="flex items-center justify-between">
                    <div>
                      <Label>Location Services</Label>
                      <p className="text-sm text-muted-foreground">
                        {location 
                          ? `Location: ${location.lat.toFixed(6)}, ${location.lng.toFixed(6)}`
                          : "No location set - Click to get current location"
                        }
                      </p>
                    </div>
                    <Button 
                      variant="outline" 
                      onClick={getCurrentLocation}
                      disabled={isGettingLocation}
                    >
                      {isGettingLocation ? (
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      ) : (
                        <Navigation className="h-4 w-4 mr-2" />
                      )}
                      {isGettingLocation ? "Getting..." : "Get Location"}
                    </Button>
                  </div>
                </div>
                
                <Button onClick={handleUpdateProfile} className="w-full sm:w-auto polio-glow">
                  Update Profile
                </Button>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}