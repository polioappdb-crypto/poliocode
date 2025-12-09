"use client"

import { useState, useEffect } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Bell, ChevronLeft, ChevronRight, Eye, X } from "lucide-react"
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

export function NotificationCarousel() {
  const { user } = useAuth()
  const { toast } = useToast()
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [currentIndex, setCurrentIndex] = useState(0)
  const [isExpanded, setIsExpanded] = useState(false)

  useEffect(() => {
    if (!user?.uid) return

    // Subscribe to real-time notifications
    const unsubscribe = subscribeToNotifications(user.uid, (newNotifications) => {
      setNotifications(newNotifications)
      setUnreadCount(newNotifications.filter(n => !n.isRead).length)
    })

    return () => unsubscribe()
  }, [user?.uid])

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

  if (notifications.length === 0) return null

  return (
    <div className="w-full px-4 py-2">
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
                onClick={() => setIsExpanded(!isExpanded)}
                className="h-6 w-6 hover:bg-blue-100"
              >
                {isExpanded ? <X className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
              </Button>
            </div>
          </div>

          {/* Current Notification Display */}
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
                <p className={`text-xs mt-1 ${
                  isExpanded ? "line-clamp-none" : "line-clamp-2"
                } ${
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
  )
}