"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Search, Activity, Calendar, User, Loader2 } from "lucide-react"
import { useAuth } from "@/components/auth-provider"
import { getVaccinationRecords } from "@/lib/firebase-utils"

interface VaccinationRecord {
  id: string
  citizenName: string
  age: number
  houseNumber: string
  doses: {
    doseNumber: number
    date: string
    vaccinator: string
  }[]
  status: "pending" | "partial" | "complete"
  userId?: string
}

export function VaccinationRecords() {
  const { user } = useAuth()
  const [searchTerm, setSearchTerm] = useState("")
  const [records, setRecords] = useState<VaccinationRecord[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadRecords()
  }, [user])

  const loadRecords = async () => {
    try {
      const recordsData = await getVaccinationRecords({ teamId: user?.teamId })
      setRecords(recordsData as any)
      setLoading(false)
    } catch (error) {
      console.error("Error loading records:", error)
      setLoading(false)
    }
  }

  const filteredRecords = records.filter(
    (record) =>
      record.citizenName.toLowerCase().includes(searchTerm.toLowerCase()) || record.houseNumber.includes(searchTerm),
  )

  const getStatusColor = (status: string) => {
    switch (status) {
      case "complete":
        return "default"
      case "partial":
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
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold">Vaccination Records</h2>
          <p className="text-muted-foreground">View and manage citizen vaccination records</p>
        </div>
      </div>

      {/* Search */}
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center space-x-2">
            <Search className="h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by name or house number..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="flex-1"
            />
          </div>
        </CardContent>
      </Card>

      {/* Records List */}
      <div className="grid gap-4">
        {filteredRecords.map((record) => (
          <Card key={record.id}>
            <CardContent className="p-4">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-4 gap-4">
                <div className="flex items-center space-x-4">
                  <div className="flex items-center justify-center w-12 h-12 bg-purple-100 rounded-lg">
                    <User className="h-6 w-6 text-purple-600" />
                  </div>
                  <div>
                    <h3 className="font-semibold">{record.citizenName}</h3>
                    <p className="text-sm text-muted-foreground">
                      Age: {record.age} • House: #{record.houseNumber}
                    </p>
                  </div>
                </div>
                <Badge variant={getStatusColor(record.status)}>
                  {record.status === "complete"
                    ? "Fully Vaccinated"
                    : record.status === "partial"
                      ? "Partially Vaccinated"
                      : "Pending"}
                </Badge>
              </div>

              <div className="space-y-2">
                <h4 className="font-medium flex items-center">
                  <Activity className="h-4 w-4 mr-2" />
                  Vaccination History
                </h4>
                <div className="grid gap-2">
                  {record.doses?.map((dose, index) => (
                    <div key={index} className="flex items-center justify-between p-2 bg-green-50 rounded-lg">
                      <div className="flex items-center space-x-2">
                        <Calendar className="h-4 w-4 text-green-600" />
                        <span className="text-sm font-medium">Dose {dose.doseNumber}</span>
                      </div>
                      <div className="text-right">
                        <p className="text-sm">{dose.date}</p>
                        <p className="text-xs text-muted-foreground">{dose.vaccinator}</p>
                      </div>
                    </div>
                  ))}
                </div>

                {record.status !== "complete" && (
                  <div className="p-2 bg-orange-50 rounded-lg">
                    <p className="text-sm text-orange-700">
                      Next dose due:{" "}
                      {record.doses?.length === 1 ? "1 month from first dose" : "1 month from second dose"}
                    </p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        ))}

        {filteredRecords.length === 0 && (
          <Card>
            <CardContent className="text-center py-8">
              <User className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium mb-2">No vaccination records found</h3>
              <p className="text-muted-foreground">
                {records.length === 0
                  ? "Vaccination records will appear here as they are created in the Start Work tab"
                  : "No records match your search criteria"}
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}