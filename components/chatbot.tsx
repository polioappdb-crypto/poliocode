"use client"

import { useState, useRef, useEffect, useCallback } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"

import { MessageCircle, X, Users, Shield, Phone, MapPin, Calendar, HelpCircle, ArrowLeft } from "lucide-react"

interface ChatMessage {
  id: string
  type: "bot" | "user"
  content: string
  timestamp: Date
}

interface MenuOption {
  id: string
  label: string
  icon: any
  action: string
  submenu?: MenuOption[]
}

export function Chatbot() {
  const [isOpen, setIsOpen] = useState(false)
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "1",
      type: "bot",
      content: "Welcome to Polio Campaign Assistant! How can I help you today?",
      timestamp: new Date(),
    },
  ])
  const [currentMenu, setCurrentMenu] = useState<MenuOption[]>([])
  const [menuHistory, setMenuHistory] = useState<MenuOption[][]>([])

  const mainMenu: MenuOption[] = [
    {
      id: "vaccination",
      label: "Vaccination Info",
      icon: Shield,
      action: "vaccination_info",
      submenu: [
        { id: "schedule", label: "Vaccination Schedule", icon: Calendar, action: "vaccination_schedule" },
        { id: "locations", label: "Vaccination Centers", icon: MapPin, action: "vaccination_locations" },
        { id: "requirements", label: "Requirements", icon: HelpCircle, action: "vaccination_requirements" },
      ],
    },
    {
      id: "campaign",
      label: "Campaign Info",
      icon: Users,
      action: "campaign_info",
      submenu: [
        { id: "progress", label: "Campaign Progress", icon: Calendar, action: "campaign_progress" },
        { id: "teams", label: "Team Information", icon: Users, action: "team_info" },
        { id: "coverage", label: "Area Coverage", icon: MapPin, action: "area_coverage" },
      ],
    },
    {
      id: "support",
      label: "Support & Help",
      icon: HelpCircle,
      action: "support",
      submenu: [
        { id: "contact", label: "Contact Support", icon: Phone, action: "contact_support" },
        { id: "faq", label: "Frequently Asked Questions", icon: HelpCircle, action: "faq" },
        { id: "emergency", label: "Emergency Contact", icon: Phone, action: "emergency_contact" },
      ],
    },
    {
      id: "account",
      label: "Account Help",
      icon: Users,
      action: "account_help",
      submenu: [
        { id: "login", label: "Login Issues", icon: Users, action: "login_help" },
        { id: "registration", label: "Registration Help", icon: Users, action: "registration_help" },
        { id: "roles", label: "User Roles", icon: Shield, action: "roles_info" },
      ],
    },
  ]

  const responses: { [key: string]: string } = {
    vaccination_info:
      "Our vaccination campaign provides free polio vaccines to all eligible citizens. The campaign runs for 3 days with door-to-door service.",
    vaccination_schedule:
      "Vaccination Schedule:\n• Day 1-3: Door-to-door vaccination\n• Operating hours: 8:00 AM - 6:00 PM\n• No appointment needed\n• Free for all citizens",
    vaccination_locations:
      "Vaccination is available:\n• Door-to-door service in all areas\n• Mobile vaccination units\n• Health centers as backup\n• Request home service through the app",
    vaccination_requirements:
      "Requirements:\n• No documents needed\n• All ages welcome\n• Pregnant women can receive vaccine\n• Previous vaccination history not required",
    campaign_info:
      "The current polio vaccination campaign covers all residential areas with trained teams visiting every household.",
    campaign_progress:
      "Campaign Progress:\n• Teams deployed: Active\n• Areas covered: Ongoing\n• Vaccination rate: Updated daily\n• Expected completion: 3 days",
    team_info:
      "Vaccination teams consist of 2 trained workers each, equipped with vaccines and safety equipment. Teams are assigned specific areas for systematic coverage.",
    area_coverage:
      "All residential blocks and sectors are covered systematically. Teams follow assigned routes to ensure no household is missed.",
    support: "Support is available 24/7 for any vaccination-related queries or assistance.",
    contact_support:
      "Contact Support:\n• Phone: 1234-567-890\n• Email: support@polioapp.com\n• Emergency: 911\n• Available 24/7",
    faq: "Common Questions:\n• Is vaccination mandatory? - Recommended for all\n• Any side effects? - Minimal, very safe\n• Cost? - Completely free\n• Age limit? - None, all ages",
    emergency_contact:
      "Emergency Contacts:\n• Medical Emergency: 911\n• Campaign Helpline: 1234-567-890\n• Supervisor Contact: Available in app",
    account_help: "Account assistance for login, registration, and role-related queries.",
    login_help:
      "Login Help:\n• Use registered email and password\n• Select correct role (Supervisor/Worker/Citizen)\n• Contact support if issues persist\n• Password reset available",
    registration_help:
      "Registration Help:\n• Provide valid email address\n• Choose appropriate role\n• Fill all required fields\n• Verify email if prompted",
    roles_info:
      "User Roles:\n• Citizen: Track vaccination, request service\n• Worker: Record vaccinations, visit houses\n• Supervisor: Manage teams, monitor progress",
  }

  // Ref for unique message IDs and scroll management
  const messageIdRef = useRef(0)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const scrollAreaRef = useRef<HTMLDivElement>(null)

  const addMessage = useCallback((content: string, type: "bot" | "user" = "bot") => {
    messageIdRef.current += 1
    const newMessage: ChatMessage = {
      id: `msg-${Date.now()}-${messageIdRef.current}`,
      type,
      content,
      timestamp: new Date(),
    }
    setMessages((prev) => [...prev, newMessage])
  }, [])

  // Auto-scroll to bottom when new messages are added
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' })
    }
  }, [messages])

  const handleMenuClick = (option: MenuOption) => {
    // Add user message
    addMessage(option.label, "user")

    if (option.submenu) {
      setMenuHistory((prev) => [...prev, currentMenu])
      setCurrentMenu(option.submenu)
      addMessage("Please select from the following options:")
    } else {
      const response = responses[option.action] || "I'm here to help! Please select an option from the menu."
      addMessage(response)

      // Reset to main menu after response
      setTimeout(() => {
        setCurrentMenu(mainMenu)
        setMenuHistory([])
      }, 1000)
    }
  }

  const handleBack = () => {
    if (menuHistory.length > 0) {
      const previousMenu = menuHistory[menuHistory.length - 1]
      setCurrentMenu(previousMenu)
      setMenuHistory((prev) => prev.slice(0, -1))
    } else {
      setCurrentMenu(mainMenu)
    }
  }

  const handleOpen = () => {
    setIsOpen(true)
    setCurrentMenu(mainMenu)
    setMenuHistory([])
  }

  const handleClose = () => {
    setIsOpen(false)
    setCurrentMenu([])
    setMenuHistory([])
  }

  return (
    <>
      {/* Chat Toggle Button */}
      {!isOpen && (
        <Button
          onClick={handleOpen}
          className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 h-14 w-14 sm:h-16 sm:w-16 rounded-full shadow-2xl z-50 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 border-2 border-white/20 transform hover:scale-110 transition-all duration-300 backdrop-blur-lg"
          size="icon"
        >
          <MessageCircle className="h-6 w-6 sm:h-7 sm:w-7 text-white drop-shadow-sm" />
          <span className="absolute -top-1 -right-1 h-4 w-4 bg-red-500 rounded-full border-2 border-white animate-pulse" />
        </Button>
      )}

      {/* Chat Window */}
      {isOpen && (
        <Card className="fixed bottom-4 right-4 w-[calc(100vw-2rem)] max-w-sm h-[70vh] max-h-[500px] sm:bottom-6 sm:right-6 sm:w-96 sm:h-[500px] shadow-2xl z-50 flex flex-col floating-card border-white/20">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3 bg-gradient-to-r from-blue-600/95 to-blue-700/95 backdrop-blur-lg text-white rounded-t-lg shrink-0 border-b border-blue-500/30">
            <CardTitle className="text-sm sm:text-base font-semibold truncate flex items-center">
              <MessageCircle className="h-4 w-4 mr-2 shrink-0" />
              Polio Assistant
            </CardTitle>
            <div className="flex items-center space-x-2 shrink-0">
              {menuHistory.length > 0 && (
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={handleBack}
                  className="h-7 w-7 text-white hover:bg-white/20 shrink-0 rounded-full transition-colors"
                >
                  <ArrowLeft className="h-4 w-4" />
                </Button>
              )}
              <Button
                variant="ghost"
                size="icon"
                onClick={handleClose}
                className="h-7 w-7 text-white hover:bg-white/20 shrink-0 rounded-full transition-colors"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </CardHeader>

          <CardContent className="flex-1 p-0 flex flex-col min-h-0 bg-gradient-to-b from-white/10 to-white/5 backdrop-blur-sm">
            {/* Messages */}
            <div className="flex-1 min-h-0 relative">
              <div className="h-full overflow-y-auto" ref={scrollAreaRef}>
                <div className="p-3 sm:p-4 space-y-3 pb-6">
                  {messages.map((message) => (
                    <div key={message.id} className={`flex ${message.type === "user" ? "justify-end" : "justify-start"}`}>
                      <div
                        className={`max-w-[85%] p-3 rounded-2xl text-sm break-words backdrop-blur-md transition-all duration-200 hover:scale-[1.02] ${
                          message.type === "user" 
                            ? "bg-gradient-to-r from-blue-600 to-blue-700 text-white border border-blue-400/30 shadow-lg" 
                            : "bg-white/90 text-gray-900 border border-white/50 shadow-md"
                        }`}
                      >
                        <div className="whitespace-pre-line leading-relaxed">{message.content}</div>
                        <div className={`text-xs opacity-70 mt-2 ${
                          message.type === "user" ? "text-blue-100" : "text-gray-500"
                        }`}>
                          {message.timestamp.toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </div>
                      </div>
                    </div>
                  ))}
                  <div ref={messagesEndRef} />
                </div>
              </div>
            </div>

            {/* Menu Options */}
            <div className="border-t border-white/20 p-3 bg-gradient-to-r from-white/15 to-white/10 backdrop-blur-lg shrink-0 rounded-b-lg">
              <div className="grid grid-cols-1 gap-2 max-h-40 overflow-y-auto">
                {(currentMenu.length > 0 ? currentMenu : mainMenu).map((option) => {
                  const IconComponent = option.icon
                  return (
                    <Button
                      key={option.id}
                      variant="outline"
                      size="sm"
                      onClick={() => handleMenuClick(option)}
                      className="justify-start h-9 text-xs sm:text-sm bg-white/80 hover:bg-white/90 border-white/40 hover:border-white/60 transition-all duration-200 shadow-sm hover:shadow-md backdrop-blur-sm"
                    >
                      <IconComponent className="h-3.5 w-3.5 mr-2.5 shrink-0 text-blue-600" />
                      <span className="truncate font-medium">{option.label}</span>
                    </Button>
                  )
                })}
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </>
  )
}
