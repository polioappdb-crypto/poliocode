"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Checkbox } from "@/components/ui/checkbox"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"
import { 
  Info, 
  LogOut, 
  Send, 
  Search, 
  Calendar,
  Users,
  UserCheck,
  Shield,
  Globe,
  Eye,
  Clock,
  Plus
} from "lucide-react"
import { 
  createInfoPost, 
  getInfoPosts, 
  markNotificationAsRead,
  getInfoCenterPosts 
} from "@/lib/firebase-utils"

interface InfoPost {
  id: string
  title: string
  content: string
  audience: string[]
  createdAt: string
  isPublic: boolean
  readBy?: string[]
}

export default function InfoCenterDashboard() {
  const router = useRouter()
  const { toast } = useToast()
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  
  // Post creation form
  const [postForm, setPostForm] = useState({
    title: "",
    content: "",
    audience: [] as string[]
  })
  
  // Post history
  const [posts, setPosts] = useState<InfoPost[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    // Check authentication
    const session = localStorage.getItem('infoCenterSession')
    if (!session) {
      router.push('/info-center')
      return
    }

    try {
      const sessionData = JSON.parse(session)
      if (!sessionData.isAuthenticated) {
        router.push('/info-center')
        return
      }
      setIsAuthenticated(true)
      loadPosts()
    } catch {
      router.push('/info-center')
    }
  }, [router])

  const loadPosts = async () => {
    try {
      setIsLoading(true)
      const allPosts = await getInfoCenterPosts()
      setPosts(allPosts)
    } catch (error) {
      toast({
        title: "Error Loading Posts",
        description: "Failed to load post history",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleLogout = () => {
    localStorage.removeItem('infoCenterSession')
    router.push('/info-center')
  }

  const handleAudienceChange = (audience: string, checked: boolean) => {
    if (audience === 'public') {
      if (checked) {
        // When public is selected, select all
        setPostForm(prev => ({
          ...prev,
          audience: ['public', 'supervisor', 'citizen', 'worker']
        }))
      } else {
        // When public is deselected, clear all
        setPostForm(prev => ({
          ...prev,
          audience: []
        }))
      }
    } else {
      setPostForm(prev => {
        const newAudience = checked 
          ? [...prev.audience.filter(a => a !== 'public'), audience]
          : prev.audience.filter(a => a !== audience)
        
        // Remove public if not all individual roles are selected
        const hasAllRoles = ['supervisor', 'citizen', 'worker'].every(role => 
          newAudience.includes(role)
        )
        
        return {
          ...prev,
          audience: hasAllRoles && !newAudience.includes('public') 
            ? [...newAudience, 'public']
            : newAudience.filter(a => a !== 'public')
        }
      })
    }
  }

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!postForm.title.trim() || !postForm.content.trim() || postForm.audience.length === 0) {
      toast({
        title: "Missing Information",
        description: "Please fill in all fields and select at least one audience",
        variant: "destructive",
      })
      return
    }

    setIsLoading(true)
    try {
      await createInfoPost({
        title: postForm.title,
        content: postForm.content,
        audience: postForm.audience,
        isPublic: postForm.audience.includes('public')
      })

      toast({
        title: "Post Created",
        description: "Information has been published successfully",
      })

      // Reset form
      setPostForm({
        title: "",
        content: "",
        audience: []
      })

      // Reload posts
      await loadPosts()
    } catch (error) {
      toast({
        title: "Error Creating Post",
        description: "Failed to publish information",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const filteredPosts = posts.filter(post =>
    post.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    post.content.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const getAudienceIcons = (audience: string[]) => {
    const icons = []
    if (audience.includes('public') || audience.includes('supervisor')) {
      icons.push(<Shield key="supervisor" className="h-4 w-4 text-blue-600" title="Supervisors" />)
    }
    if (audience.includes('public') || audience.includes('citizen')) {
      icons.push(<Users key="citizen" className="h-4 w-4 text-purple-600" title="Citizens" />)
    }
    if (audience.includes('public') || audience.includes('worker')) {
      icons.push(<UserCheck key="worker" className="h-4 w-4 text-green-600" title="Workers" />)
    }
    if (audience.includes('public')) {
      icons.push(<Globe key="public" className="h-4 w-4 text-orange-600" title="Public" />)
    }
    return icons
  }

  if (!isAuthenticated) {
    return <div className="bg-polio-dashboard min-h-screen" />
  }

  return (
    <div className="bg-polio-dashboard min-h-screen">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-white/10 backdrop-blur-md border-b border-white/20 shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16 sm:h-18">
            <div className="flex items-center space-x-3 sm:space-x-4">
              <div className="bg-green-600/20 p-3 rounded-xl backdrop-blur-sm border border-green-500/20">
                <Info className="h-6 w-6 sm:h-7 sm:w-7 text-green-600" />
              </div>
              <div>
                <h1 className="text-lg sm:text-xl lg:text-2xl font-semibold text-gray-900">Information Center</h1>
                <p className="text-sm sm:text-base text-gray-600">Campaign Information Management</p>
              </div>
            </div>
            <Button 
              variant="outline" 
              onClick={handleLogout} 
              size="sm" 
              className="glass-effect border-white/30 px-3 sm:px-4 py-2"
            >
              <LogOut className="h-4 w-4 mr-0 sm:mr-2" />
              <span className="hidden sm:inline font-medium">Logout</span>
            </Button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-8">
        <Tabs defaultValue="new-post" className="space-y-4 sm:space-y-6">
          <div className="sticky top-16 sm:top-18 z-40 bg-polio-dashboard/95 backdrop-blur-sm pb-4">
            <TabsList className="grid w-full grid-cols-2 h-auto p-1 glass-effect">
              <TabsTrigger value="new-post" className="text-xs sm:text-sm py-2 px-3">
                <Plus className="h-4 w-4 mr-2" />
                New Post
              </TabsTrigger>
              <TabsTrigger value="history" className="text-xs sm:text-sm py-2 px-3">
                <Clock className="h-4 w-4 mr-2" />
                Post History
              </TabsTrigger>
            </TabsList>
          </div>

          {/* New Post Tab */}
          <TabsContent value="new-post" className="space-y-6">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold">Create Information Post</h2>
              <p className="text-sm sm:text-base text-muted-foreground">
                Broadcast important information to specific audiences
              </p>
            </div>

            <Card className="floating-card">
              <CardHeader>
                <CardTitle className="flex items-center text-green-600">
                  <Send className="h-5 w-5 mr-2" />
                  New Information Post
                </CardTitle>
                <CardDescription>
                  Create and distribute important campaign information
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleCreatePost} className="space-y-6">
                  <div className="space-y-2">
                    <Label htmlFor="title">Post Title</Label>
                    <Input
                      id="title"
                      placeholder="Enter post title..."
                      value={postForm.title}
                      onChange={(e) => setPostForm(prev => ({...prev, title: e.target.value}))}
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="content">Content</Label>
                    <Textarea
                      id="content"
                      placeholder="Enter post content..."
                      rows={6}
                      value={postForm.content}
                      onChange={(e) => setPostForm(prev => ({...prev, content: e.target.value}))}
                      required
                    />
                  </div>

                  <div className="space-y-3">
                    <Label>Target Audience</Label>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="flex items-center space-x-2">
                        <Checkbox
                          id="public"
                          checked={postForm.audience.includes('public')}
                          onCheckedChange={(checked) => handleAudienceChange('public', checked as boolean)}
                        />
                        <Label htmlFor="public" className="flex items-center cursor-pointer">
                          <Globe className="h-4 w-4 mr-2 text-orange-600" />
                          Public (All)
                        </Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Checkbox
                          id="supervisor"
                          checked={postForm.audience.includes('supervisor')}
                          onCheckedChange={(checked) => handleAudienceChange('supervisor', checked as boolean)}
                        />
                        <Label htmlFor="supervisor" className="flex items-center cursor-pointer">
                          <Shield className="h-4 w-4 mr-2 text-blue-600" />
                          Supervisors
                        </Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Checkbox
                          id="citizen"
                          checked={postForm.audience.includes('citizen')}
                          onCheckedChange={(checked) => handleAudienceChange('citizen', checked as boolean)}
                        />
                        <Label htmlFor="citizen" className="flex items-center cursor-pointer">
                          <Users className="h-4 w-4 mr-2 text-purple-600" />
                          Citizens
                        </Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Checkbox
                          id="worker"
                          checked={postForm.audience.includes('worker')}
                          onCheckedChange={(checked) => handleAudienceChange('worker', checked as boolean)}
                        />
                        <Label htmlFor="worker" className="flex items-center cursor-pointer">
                          <UserCheck className="h-4 w-4 mr-2 text-green-600" />
                          Workers
                        </Label>
                      </div>
                    </div>
                  </div>

                  <Button 
                    type="submit" 
                    className="w-full polio-glow" 
                    disabled={isLoading}
                  >
                    {isLoading ? "Publishing..." : "Publish Post"}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Post History Tab */}
          <TabsContent value="history" className="space-y-6">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold">Post History</h2>
              <p className="text-sm sm:text-base text-muted-foreground">
                View and search previous information posts
              </p>
            </div>

            {/* Search */}
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center space-x-2">
                  <Search className="h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search posts by title or content..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
              </CardContent>
            </Card>

            {/* Posts List */}
            <div className="space-y-4">
              {filteredPosts.length > 0 ? (
                filteredPosts.map((post) => (
                  <Card key={post.id} className="hover:shadow-md transition-shadow">
                    <CardContent className="pt-6">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center space-x-2 mb-2">
                            <h3 className="font-semibold">{post.title}</h3>
                            <div className="flex items-center space-x-1">
                              {getAudienceIcons(post.audience)}
                            </div>
                          </div>
                          <p className="text-sm text-muted-foreground mb-3 line-clamp-3">
                            {post.content}
                          </p>
                          <div className="flex items-center space-x-4 text-xs text-muted-foreground">
                            <div className="flex items-center space-x-1">
                              <Calendar className="h-3 w-3" />
                              <span>{new Date(post.createdAt).toLocaleDateString()}</span>
                            </div>
                            <div className="flex items-center space-x-1">
                              <Eye className="h-3 w-3" />
                              <span>{post.readBy?.length || 0} views</span>
                            </div>
                          </div>
                        </div>
                        <Badge variant={post.isPublic ? "default" : "secondary"}>
                          {post.isPublic ? "Public" : "Targeted"}
                        </Badge>
                      </div>
                    </CardContent>
                  </Card>
                ))
              ) : (
                <Card>
                  <CardContent className="text-center py-12">
                    <Info className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                    <h3 className="text-lg font-medium mb-2">No Posts Found</h3>
                    <p className="text-muted-foreground">
                      {searchTerm ? "No posts match your search criteria" : "No information posts have been created yet"}
                    </p>
                  </CardContent>
                </Card>
              )}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}