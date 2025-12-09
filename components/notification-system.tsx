"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Bell, Eye, Clock, X, Info, ChevronLeft, ChevronRight } from "lucide-react"
import { useAuth } from "@/components/auth-provider"
import { 
  subscribeToNotifications,
  markNotificationAsRead
} from "@/lib/firebase-utils"
import { useToast } from "@/hooks/use-toast"

interface Notification {
  id: string
  title: string
  content: string
  type: string
  isRead: boolean
  createdAt: any
  postId?: string
}

export function NotificationSystem() {
  const { user } = useAuth()
  const { toast } = useToast()
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [isOpen, setIsOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [currentIndex, setCurrentIndex] = useState(0)
  const [isMobile, setIsMobile] = useState(false)
  const [teamSession, setTeamSession] = useState<any>(null)

  // Check for team session for workers
  useEffect(() => {
    const savedTeamSession = localStorage.getItem('teamSession')
    if (savedTeamSession) {
      setTeamSession(JSON.parse(savedTeamSession))
    }
  }, [])

  // Get effective user ID (regular user or team session)
  const effectiveUserId = user?.uid || teamSession?.id

  // Check if mobile on mount and resize
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768)
    }
    
    checkMobile()
    window.addEventListener('resize', checkMobile)
    return () => window.removeEventListener('resize', checkMobile)
  }, [])

  useEffect(() => {
    if (!effectiveUserId) return

    // Subscribe to real-time notifications
    const unsubscribe = subscribeToNotifications(effectiveUserId, (newNotifications) => {
      setNotifications(newNotifications)
      setUnreadCount(newNotifications.filter(n => !n.isRead).length)
    })

    return () => unsubscribe()
  }, [effectiveUserId])

  const handleNotificationClick = async (notification: Notification) => {
    if (!notification.isRead) {
      try {
        await markNotificationAsRead(notification.id)
        setNotifications(prev => 
          prev.map(n => 
            n.id === notification.id ? { ...n, isRead: true } : n
          )
        )
        setUnreadCount(prev => Math.max(0, prev - 1))
      } catch (error) {
        toast({
          title: "Error",
          description: "Failed to mark notification as read",
          variant: "destructive",
        })
      }
    }
  }

  const handleMarkAllAsRead = async () => {
    setIsLoading(true)
    try {
      const unreadNotifications = notifications.filter(n => !n.isRead)
      await Promise.all(
        unreadNotifications.map(notification => 
          markNotificationAsRead(notification.id)
        )
      )
      
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })))
      setUnreadCount(0)
      
      toast({
        title: "Success",
        description: "All notifications marked as read",
      })
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to mark notifications as read",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const nextNotification = () => {
    setCurrentIndex(prev => (prev + 1) % notifications.length)
  }

  const prevNotification = () => {
    setCurrentIndex(prev => (prev - 1 + notifications.length) % notifications.length)
  }

  const formatDate = (timestamp: any) => {
    if (!timestamp) return ""
    
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp)
    const now = new Date()
    const diffInHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60))
    
    if (diffInHours < 1) return "Just now"
    if (diffInHours < 24) return `${diffInHours}h ago`
    if (diffInHours < 48) return "Yesterday"
    return date.toLocaleDateString()
  }

  return (
    <div className="relative">
      {/* Notification Bell Button */}
      <Button
        variant="ghost"
        size="icon"
        onClick={() => setIsOpen(!isOpen)}
        className="relative hover:bg-white/10"
      >
        <Bell className="h-5 w-5" />
        {unreadCount > 0 && (
          <Badge 
            variant="destructive" 
            className="absolute -top-1 -right-1 h-5 w-5 flex items-center justify-center text-xs p-0 min-w-[20px]"
          >
            {unreadCount > 99 ? "99+" : unreadCount}
          </Badge>
        )}
      </Button>

      {/* Desktop Floating Panel */}
      {isOpen && !isMobile && (
        <div className="absolute right-0 top-full mt-2 w-96 max-w-[calc(100vw-2rem)] z-50">
          <Card className="shadow-xl border-white/20 floating-card">
            <CardHeader className="bg-gradient-to-r from-blue-600/95 to-blue-700/95 text-white rounded-t-lg">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-lg flex items-center">
                    <Bell className="h-5 w-5 mr-2" />
                    Notifications
                  </CardTitle>
                  <CardDescription className="text-blue-100">
                    {unreadCount > 0 ? `${unreadCount} unread messages` : "All caught up!"}
                  </CardDescription>
                </div>
                <div className="flex items-center space-x-2">
                  {unreadCount > 0 && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={handleMarkAllAsRead}
                      disabled={isLoading}
                      className="text-white hover:bg-white/20 text-xs"
                    >
                      <Eye className="h-3 w-3 mr-1" />
                      Mark all read
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setIsOpen(false)}
                    className="text-white hover:bg-white/20 h-8 w-8"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-0 max-h-96">
              {notifications.length > 0 ? (
                <ScrollArea className="h-full">
                  <div className="p-2 space-y-2">
                    {notifications.slice(0, 10).map((notification) => (
                      <div
                        key={notification.id}
                        className={`p-3 rounded-lg border cursor-pointer transition-all hover:bg-blue-50 ${
                          notification.isRead 
                            ? "bg-gray-50 border-gray-200" 
                            : "bg-blue-50 border-blue-200 shadow-sm"
                        }`}
                        onClick={() => handleNotificationClick(notification)}
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center space-x-2 mb-1">
                              <Info className="h-4 w-4 text-blue-600 flex-shrink-0" />
                              <h4 className={`text-sm font-medium truncate ${
                                notification.isRead ? "text-gray-600" : "text-gray-900"
                              }`}>
                                {notification.title}
                              </h4>
                              {!notification.isRead && (
                                <div className="w-2 h-2 bg-blue-600 rounded-full flex-shrink-0" />
                              )}
                            </div>
                            <p className={`text-xs mb-2 line-clamp-3 ${
                              notification.isRead ? "text-gray-500" : "text-gray-700"
                            }`}>
                              {notification.content}
                            </p>
                            <div className="flex items-center text-xs text-gray-400">
                              <Clock className="h-3 w-3 mr-1" />
                              {formatDate(notification.createdAt)}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                    
                    {notifications.length > 10 && (
                      <div className="text-center py-2">
                        <p className="text-xs text-gray-500">
                          Showing latest 10 notifications
                        </p>
                      </div>
                    )}
                  </div>
                </ScrollArea>
              ) : (
                <div className="text-center py-8">
                  <Bell className="h-12 w-12 mx-auto text-gray-400 mb-3" />
                  <h3 className="text-sm font-medium text-gray-500 mb-1">No notifications</h3>
                  <p className="text-xs text-gray-400">
                    You're all caught up! New information will appear here.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Mobile Carousel Panel */}
      {isOpen && isMobile && notifications.length > 0 && (
        <div className="fixed inset-x-0 top-16 z-50 px-4">
          <Card className="floating-card border-white/20 bg-white/95 backdrop-blur-sm">
            <CardContent className="p-3">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center space-x-2">
                  <Bell className="h-4 w-4 text-blue-600" />
                  <span className="text-sm font-medium text-gray-700">Notifications</span>
                  {unreadCount > 0 && (
                    <Badge variant="destructive" className="h-5 px-2 text-xs">
                      {unreadCount}
                    </Badge>
                  )}
                </div>
                <div className="flex items-center space-x-1">
                  {notifications.length > 1 && (
                    <>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={prevNotification}
                        className="h-6 w-6 hover:bg-blue-100"
                      >
                        <ChevronLeft className="h-3 w-3" />
                      </Button>
                      <span className="text-xs text-gray-500 px-2">
                        {currentIndex + 1}/{notifications.length}
                      </span>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={nextNotification}
                        className="h-6 w-6 hover:bg-blue-100"
                      >
                        <ChevronRight className="h-3 w-3" />
                      </Button>
                    </>
                  )}
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setIsOpen(false)}
                    className="h-6 w-6 hover:bg-blue-100"
                  >
                    <X className="h-3 w-3" />
                  </Button>
                </div>
              </div>

              {/* Current Notification Display or Empty State */}
              {notifications.length > 0 ? (
                <div 
                  className={`cursor-pointer transition-all hover:bg-blue-50 rounded-lg p-2 ${
                    !notifications[currentIndex]?.isRead ? "bg-blue-50 border-l-4 border-blue-500" : "bg-gray-50"
                  }`}
                  onClick={() => handleNotificationClick(notifications[currentIndex])}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <h4 className={`text-sm font-medium truncate ${
                        notifications[currentIndex]?.isRead ? "text-gray-600" : "text-gray-900"
                      }`}>
                        {notifications[currentIndex]?.title}
                      </h4>
                      <p className={`text-xs mt-1 line-clamp-2 ${
                        notifications[currentIndex]?.isRead ? "text-gray-500" : "text-gray-700"
                      }`}>
                        {notifications[currentIndex]?.content}
                      </p>
                      <div className="flex items-center justify-between mt-2">
                        <span className="text-xs text-gray-400">
                          {formatDate(notifications[currentIndex]?.createdAt)}
                        </span>
                        {!notifications[currentIndex]?.isRead && (
                          <div className="w-2 h-2 bg-blue-600 rounded-full" />
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center py-4">
                  <Bell className="h-8 w-8 mx-auto text-gray-400 mb-2" />
                  <h3 className="text-sm font-medium text-gray-500 mb-1">No notifications</h3>
                  <p className="text-xs text-gray-400 mb-3">
                    You're all caught up! New information will appear here.
                  </p>
                </div>
              )}

              {/* Mobile swipe indicators */}
              {notifications.length > 1 && (
                <div className="flex justify-center mt-2 space-x-1">
                  {notifications.slice(0, 5).map((_, index) => (
                    <div
                      key={index}
                      className={`w-2 h-2 rounded-full transition-colors ${
                        index === currentIndex % 5 ? "bg-blue-600" : "bg-gray-300"
                      }`}
                    />
                  ))}
                  {notifications.length > 5 && (
                    <span className="text-xs text-gray-400 ml-2">+{notifications.length - 5}</span>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}