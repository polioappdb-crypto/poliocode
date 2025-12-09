"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Plus, User, Edit, Trash2, Loader2 } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { useAuth } from "@/components/auth-provider"
import { createFamilyMember, getFamilyMembers, deleteFamilyMember } from "@/lib/firebase-utils"

interface FamilyMember {
  id: string
  name: string
  age: number
  relation: string
  status: "pending" | "partially_vaccinated" | "fully_vaccinated"
  userId: string
}

export function FamilyManagement({ members: initialMembers }: { members?: FamilyMember[] }) {
  const { toast } = useToast()
  const { user } = useAuth()
  const [members, setMembers] = useState<FamilyMember[]>([])
  const [loading, setLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [newMember, setNewMember] = useState({
    name: "",
    age: "",
    relation: "",
  })
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)

  useEffect(() => {
    if (user?.uid) {
      loadFamilyMembers()
    }
  }, [user])

  const loadFamilyMembers = async () => {
    try {
      const familyData = await getFamilyMembers(user?.uid || "")
      setMembers(familyData)
      setLoading(false)
    } catch (error) {
      console.error("Error loading family members:", error)
      setLoading(false)
    }
  }

  const handleAddMember = async () => {
    if (!newMember.name || !newMember.age || !newMember.relation) {
      toast({
        title: "Missing Information",
        description: "Please fill in all required fields",
        variant: "destructive",
      })
      return
    }

    setIsSubmitting(true)

    try {
      await createFamilyMember({
        name: newMember.name,
        age: Number.parseInt(newMember.age),
        relation: newMember.relation,
        status: "pending",
        userId: user?.uid,
      })

      setNewMember({ name: "", age: "", relation: "" })
      setIsAddDialogOpen(false)
      await loadFamilyMembers()

      toast({
        title: "Member Added",
        description: "Family member has been added successfully",
      })
    } catch (error) {
      toast({
        title: "Addition Failed",
        description: "Unable to add family member",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDeleteMember = async (memberId: string) => {
    try {
      await deleteFamilyMember(memberId)
      await loadFamilyMembers()
      toast({
        title: "Member Removed",
        description: "Family member has been removed",
      })
    } catch (error) {
      toast({
        title: "Removal Failed",
        description: "Unable to remove family member",
        variant: "destructive",
      })
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "fully_vaccinated":
        return "default"
      case "partially_vaccinated":
        return "secondary"
      default:
        return "outline"
    }
  }

  const getStatusText = (status: string) => {
    switch (status) {
      case "fully_vaccinated":
        return "Fully Vaccinated"
      case "partially_vaccinated":
        return "Partially Vaccinated"
      default:
        return "Pending"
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
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold">Family Members</h2>
          <p className="text-muted-foreground">Manage vaccination status for your family</p>
        </div>

        <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
          <DialogTrigger asChild>
            <Button className="w-full sm:w-auto">
              <Plus className="h-4 w-4 mr-2" />
              Add Member
            </Button>
          </DialogTrigger>
          <DialogContent className="w-[95vw] max-w-md mx-auto">
            <DialogHeader>
              <DialogTitle>Add Family Member</DialogTitle>
              <DialogDescription>Add a family member to track vaccination status</DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="memberName">Full Name</Label>
                <Input
                  id="memberName"
                  placeholder="Enter full name"
                  value={newMember.name}
                  onChange={(e) => setNewMember({ ...newMember, name: e.target.value })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="memberAge">Age</Label>
                <Input
                  id="memberAge"
                  type="number"
                  placeholder="Enter age"
                  value={newMember.age}
                  onChange={(e) => setNewMember({ ...newMember, age: e.target.value })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="relation">Relationship</Label>
                <Select
                  value={newMember.relation}
                  onValueChange={(value) => setNewMember({ ...newMember, relation: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select relationship" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="spouse">Spouse</SelectItem>
                    <SelectItem value="child">Child</SelectItem>
                    <SelectItem value="parent">Parent</SelectItem>
                    <SelectItem value="sibling">Sibling</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <Button onClick={handleAddMember} className="w-full" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Add Family Member
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Family Members List */}
      <div className="grid gap-4">
        {members.map((member) => (
          <Card key={member.id}>
            <CardContent className="p-4">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="flex items-center space-x-4">
                  <div className="flex items-center justify-center w-12 h-12 bg-blue-100 rounded-lg">
                    <User className="h-6 w-6 text-blue-600" />
                  </div>
                  <div>
                    <h3 className="font-semibold">{member.name}</h3>
                    <p className="text-sm text-muted-foreground">
                      {member.relation} • Age: {member.age}
                    </p>
                  </div>
                </div>

                <div className="flex items-center space-x-3 w-full sm:w-auto">
                  <Badge variant={getStatusColor(member.status)} className="flex-1 sm:flex-none justify-center">
                    {getStatusText(member.status)}
                  </Badge>

                  <div className="flex space-x-1">
                    <Button variant="outline" size="sm">
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDeleteMember(member.id)}
                      className="text-red-600 hover:text-red-700"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}

        {members.length === 0 && (
          <Card>
            <CardContent className="text-center py-8">
              <User className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium mb-2">No Family Members Added</h3>
              <p className="text-muted-foreground mb-4">Add family members to track their vaccination status</p>
              <Button onClick={() => setIsAddDialogOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Add First Member
              </Button>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Summary Card */}
      {members.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Family Vaccination Summary</CardTitle>
            <CardDescription>Overview of vaccination status for all family members</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600">
                  {members.filter((m) => m.status === "fully_vaccinated").length}
                </div>
                <p className="text-sm text-muted-foreground">Fully Vaccinated</p>
              </div>

              <div className="text-center">
                <div className="text-2xl font-bold text-orange-600">
                  {members.filter((m) => m.status === "partially_vaccinated").length}
                </div>
                <p className="text-sm text-muted-foreground">Partially Vaccinated</p>
              </div>

              <div className="text-center">
                <div className="text-2xl font-bold text-gray-600">
                  {members.filter((m) => m.status === "pending").length}
                </div>
                <p className="text-sm text-muted-foreground">Pending</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
