"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { createFamilyMember } from "@/lib/firebase-utils"
import { useAuth } from "@/components/auth-provider"
import { toast } from "@/hooks/use-toast"
import { Loader2, AlertCircle } from "lucide-react"

interface FamilyMemberFormProps {
  onSuccess: () => void
}

export function FamilyMemberForm({ onSuccess }: FamilyMemberFormProps) {
  const { user } = useAuth()
  const [loading, setLoading] = useState(false)
  const [formData, setFormData] = useState({
    name: "",
    ageInMonths: "",
    gender: "",
    relationship: "child"
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.name || !formData.ageInMonths || !formData.gender) {
      toast({
        title: "Missing Information",
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }

    const ageMonths = parseInt(formData.ageInMonths);

    // Validate age limit (0-60 months)
    if (ageMonths < 0 || ageMonths > 60) {
      toast({
        title: "Age Restriction",
        description: "Family members must be between 0-60 months (5 years) old",
        variant: "destructive",
      });
      return;
    }

    // ✅ Prevent Firestore undefined error
    if (!user?.uid) {
      toast({
        title: "Authentication Required",
        description: "Please log in before adding a family member.",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);

    try {
      await createFamilyMember({
        userId: user.uid, //  guaranteed defined
        name: formData.name,
        ageInMonths: ageMonths,
        gender: formData.gender,
        relationship: formData.relationship,
        vaccinationStatus: "Pending",
       createdBy: user?.name || user?.email || "Unknown",
      });

      toast({
        title: "Family Member Added",
        description: `${formData.name} has been added to your family`,
      });

      // Reset form
      setFormData({
        name: "",
        ageInMonths: "",
        gender: "",
        relationship: "child",
      });

      onSuccess();
    } catch (error: any) {
      console.error("Error adding family member:", error);
      toast({
        title: "Failed to Add Member",
        description: error?.message || "Unable to add family member. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };


  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Alert>
        <AlertCircle className="h-4 w-4" />
        <AlertDescription>
          <strong>Age Limit:</strong> Only children aged 0-60 months (5 years) can be added for vaccination tracking.
        </AlertDescription>
      </Alert>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="child-name">Child's Name *</Label>
          <Input
            id="child-name"
            placeholder="Enter child's full name"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="age-months">Age in Months * (0-60)</Label>
          <Input
            id="age-months"
            type="number"
            min="0"
            max="60"
            placeholder="e.g., 24"
            value={formData.ageInMonths}
            onChange={(e) => setFormData({ ...formData, ageInMonths: e.target.value })}
            required
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="gender">Gender *</Label>
          <Select
            value={formData.gender}
            onValueChange={(value) => setFormData({ ...formData, gender: value })}
            required
          >
            <SelectTrigger>
              <SelectValue placeholder="Select gender" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="male">Male</SelectItem>
              <SelectItem value="female">Female</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="relationship">Relationship</Label>
          <Select
            value={formData.relationship}
            onValueChange={(value) => setFormData({ ...formData, relationship: value })}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select relationship" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="child">Child</SelectItem>
              <SelectItem value="son">Son</SelectItem>
              <SelectItem value="daughter">Daughter</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="pt-4">
        <Button type="submit" className="w-full polio-glow" disabled={loading}>
          {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Add Family Member
        </Button>
      </div>
    </form>
  )
}