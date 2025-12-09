import {
  collection,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  getDocs,
  getDoc,
  query,
  where,
  orderBy,
  onSnapshot,
  serverTimestamp,
  writeBatch,
  type CollectionReference,
  type Query,
  type DocumentData,
} from "firebase/firestore"
import { db } from "./firebase"

// Export the doc function so it can be used in other components
export { doc } from "firebase/firestore"

// User Management
export const createUserProfile = async (uid: string, userData: any) => {
  try {
    const userRef = doc(db, "users", uid)
    await updateDoc(userRef, {
      ...userData,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  } catch (error) {
    // If document doesn't exist, create it
    const userRef = doc(db, "users", uid)
    await updateDoc(userRef, {
      uid,
      ...userData,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  }
}

export const getUserProfile = async (uid: string) => {
  try {
    const userDoc = await getDoc(doc(db, "users", uid))
    return userDoc.exists() ? { id: userDoc.id, ...userDoc.data() } : null
  } catch (error) {
    console.error("Error getting user profile:", error)
    return null
  }
}

// Team Management
export const createTeam = async (teamData: any) => {
  try {
    return await addDoc(collection(db, "teams"), {
      ...teamData,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  } catch (error) {
    console.error("Error creating team:", error)
    throw error
  }
}

export const getTeams = async () => {
  try {
    const teamsSnapshot = await getDocs(collection(db, "teams"))
    return teamsSnapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }))
  } catch (error) {
    console.error("Error getting teams:", error)
    return []
  }
}

export const updateTeam = async (teamId: string, updates: any) => {
  try {
    await updateDoc(doc(db, "teams", teamId), {
      ...updates,
      updatedAt: serverTimestamp(),
    })
  } catch (error) {
    console.error("Error updating team:", error)
    throw error
  }
}

export const deleteTeam = async (teamId: string) => {
  try {
    const batch = writeBatch(db)

    // Delete team document (no Firebase Auth cleanup needed)
    batch.delete(doc(db, "teams", teamId))

    // Delete related house allocations
    const allocationsSnapshot = await getDocs(
      query(collection(db, "house_allocations"), where("teamId", "==", teamId))
    )
    allocationsSnapshot.docs.forEach((docRef) => {
      batch.delete(docRef.ref)
    })

    // Delete related house visits
    const visitsSnapshot = await getDocs(
      query(collection(db, "house_visits"), where("teamId", "==", teamId))
    )
    visitsSnapshot.docs.forEach((docRef) => {
      batch.delete(docRef.ref)
    })

    // Delete related vaccination records
    const recordsSnapshot = await getDocs(
      query(collection(db, "vaccination_records"), where("teamId", "==", teamId))
    )
    recordsSnapshot.docs.forEach((docRef) => {
      batch.delete(docRef.ref)
    })

    await batch.commit()
  } catch (error) {
    console.error("Error deleting team:", error)
    throw error
  }
}

// House Allocation
export const createHouseAllocation = async (allocationData: any) => {
  try {
    return await addDoc(collection(db, "house_allocations"), {
      ...allocationData,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  } catch (error) {
    console.error("Error creating house allocation:", error)
    throw error
  }
}

export const getHouseAllocations = async () => {
  try {
    const allocationsSnapshot = await getDocs(collection(db, "house_allocations"))
    return allocationsSnapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }))
  } catch (error) {
    console.error("Error getting house allocations:", error)
    return []
  }
}

export const updateHouseAllocation = async (allocationId: string, updates: any) => {
  try {
    await updateDoc(doc(db, "house_allocations", allocationId), {
      ...updates,
      updatedAt: serverTimestamp(),
    })
  } catch (error) {
    console.error("Error updating house allocation:", error)
    throw error
  }
}

// Campaign Management
export const createCampaign = async (campaignData: any) => {
  try {
    return await addDoc(collection(db, "campaigns"), {
      ...campaignData,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  } catch (error) {
    console.error("Error creating campaign:", error)
    throw error
  }
}

export const getCampaigns = async () => {
  try {
    const campaignsSnapshot = await getDocs(query(collection(db, "campaigns"), orderBy("createdAt", "desc")))
    return campaignsSnapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }))
  } catch (error) {
    console.error("Error getting campaigns:", error)
    return []
  }
}

export const updateCampaign = async (campaignId: string, updates: any) => {
  try {
    await updateDoc(doc(db, "campaigns", campaignId), {
      ...updates,
      updatedAt: serverTimestamp(),
    })
  } catch (error) {
    console.error("Error updating campaign:", error)
    throw error
  }
}
// Delete Campaign
export const deleteCampaign = async (campaignId: string) => {
  try {
    await deleteDoc(doc(db, "campaigns", campaignId))
    return true
  } catch (error) {
    console.error("Error deleting campaign:", error)
    throw error
  }
}


// Vaccination Records
export const createVaccinationRecord = async (recordData: any) => {
  try {
    return await addDoc(collection(db, "vaccination_records"), {
      ...recordData,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  } catch (error) {
    console.error("Error creating vaccination record:", error)
    throw error
  }
}

export const getVaccinationRecords = async (filters?: any) => {
  try {
    let queryRef: CollectionReference<DocumentData> | Query<DocumentData>

    if (filters?.teamId) {
      queryRef = query(collection(db, "vaccination_records"), where("teamId", "==", filters.teamId))
    } else if (filters?.userId) {
      queryRef = query(collection(db, "vaccination_records"), where("userId", "==", filters.userId))
    } else {
      queryRef = collection(db, "vaccination_records")
    }

    const recordsSnapshot = await getDocs(queryRef)
    return recordsSnapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }))
  } catch (error) {
    console.error("Error getting vaccination records:", error)
    return []
  }
}

export const updateVaccinationRecord = async (recordId: string, updates: any) => {
  try {
    await updateDoc(doc(db, "vaccination_records", recordId), {
      ...updates,
      updatedAt: serverTimestamp(),
    })
  } catch (error) {
    console.error("Error updating vaccination record:", error)
    throw error
  }
}

// House Visits
export const createHouseVisit = async (visitData: any) => {
  try {
    return await addDoc(collection(db, "house_visits"), {
      ...visitData,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  } catch (error) {
    console.error("Error creating house visit:", error)
    throw error
  }
}

export const getHouseVisits = async (teamId?: string) => {
  try {
    let queryRef: CollectionReference<DocumentData> | Query<DocumentData>

    if (teamId) {
      queryRef = query(collection(db, "house_visits"), where("teamId", "==", teamId))
    } else {
      queryRef = collection(db, "house_visits")
    }

    const visitsSnapshot = await getDocs(queryRef)
    return visitsSnapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }))
  } catch (error) {
    console.error("Error getting house visits:", error)
    return []
  }
}

export const updateHouseVisit = async (visitId: string, updates: any) => {
  try {
    await updateDoc(doc(db, "house_visits", visitId), {
      ...updates,
      updatedAt: serverTimestamp(),
    })
  } catch (error) {
    console.error("Error updating house visit:", error)
    throw error
  }
}

// Vaccination Requests
export const createVaccinationRequest = async (requestData: any) => {
  try {
    return await addDoc(collection(db, "vaccination_requests"), {
      ...requestData,
      status: "pending",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  } catch (error) {
    console.error("Error creating vaccination request:", error)
    throw error
  }
}

export const getVaccinationRequests = async () => {
  try {
    const requestsSnapshot = await getDocs(query(collection(db, "vaccination_requests"), orderBy("createdAt", "desc")))
    return requestsSnapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }))
  } catch (error) {
    console.error("Error getting vaccination requests:", error)
    return []
  }
}

export const updateVaccinationRequest = async (requestId: string, updates: any) => {
  try {
    await updateDoc(doc(db, "vaccination_requests", requestId), {
      ...updates,
      updatedAt: serverTimestamp(),
    })
  } catch (error) {
    console.error("Error updating vaccination request:", error)
    throw error
  }
}

// Family Members
export const createFamilyMember = async (memberData: any) => {
  try {
    return await addDoc(collection(db, "family_members"), {
      ...memberData,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  } catch (error) {
    console.error("Error creating family member:", error)
    throw error
  }
}

export const getFamilyMembers = async (userId: string) => {
  try {
    const membersSnapshot = await getDocs(query(collection(db, "family_members"), where("userId", "==", userId)))
    return membersSnapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }))
  } catch (error) {
    console.error("Error getting family members:", error)
    return []
  }
}

export const updateFamilyMember = async (memberId: string, updates: any) => {
  try {
    await updateDoc(doc(db, "family_members", memberId), {
      ...updates,
      updatedAt: serverTimestamp(),
    })
  } catch (error) {
    console.error("Error updating family member:", error)
    throw error
  }
}

export const deleteFamilyMember = async (memberId: string) => {
  try {
    await deleteDoc(doc(db, "family_members", memberId))
  } catch (error) {
    console.error("Error deleting family member:", error)
    throw error
  }
}

// Real-time listeners
export const subscribeToTeams = (callback: (teams: any[]) => void) => {
  return onSnapshot(
    collection(db, "teams"),
    (snapshot) => {
      const teams = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }))
      callback(teams)
    },
    (error) => {
      console.error("Error in teams subscription:", error)
      callback([])
    },
  )
}

export const subscribeToHouseVisits = (teamId: string, callback: (visits: any[]) => void) => {
  const q = query(collection(db, "house_visits"), where("teamId", "==", teamId))
  return onSnapshot(
    q,
    (snapshot) => {
      const visits = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }))
      callback(visits)
    },
    (error) => {
      console.error("Error in house visits subscription:", error)
      callback([])
    },
  )
}

// Information Center Management
export const createInfoPost = async (postData: {
  title: string
  content: string
  audience: string[]
  isPublic: boolean
}) => {
  try {
    const docRef = await addDoc(collection(db, "info_posts"), {
      ...postData,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      readBy: [], // Track who has read this post
      notifiedUsers: [] // Track who has been notified
    })
    
    // Create notifications for target audiences
    await createNotificationsForPost(docRef.id, postData)
    
    return docRef
  } catch (error) {
    console.error("Error creating info post:", error)
    throw error
  }
}

export const getInfoCenterPosts = async () => {
  try {
    const postsSnapshot = await getDocs(
      query(collection(db, "info_posts"), orderBy("createdAt", "desc"))
    )
    return postsSnapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }))
  } catch (error) {
    console.error("Error getting info posts:", error)
    return []
  }
}

export const getInfoPosts = async (userRole?: string) => {
  try {
    let q: Query<DocumentData>
    
    if (userRole) {
      // Get posts for specific user role
      q = query(
        collection(db, "info_posts"),
        where("audience", "array-contains-any", [userRole, "public"]),
        orderBy("createdAt", "desc")
      )
    } else {
      // Get all posts
      q = query(collection(db, "info_posts"), orderBy("createdAt", "desc"))
    }
    
    const postsSnapshot = await getDocs(q)
    return postsSnapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }))
  } catch (error) {
    console.error("Error getting info posts:", error)
    return []
  }
}

export const createNotificationsForPost = async (postId: string, postData: {
  title: string
  content: string
  audience: string[]
  isPublic: boolean
}) => {
  try {
    const batch = writeBatch(db)
    
    // Get all regular users that should receive this notification
    const usersSnapshot = await getDocs(collection(db, "users"))
    
    usersSnapshot.docs.forEach((userDoc) => {
      const userData = userDoc.data()
      const userRole = userData.role
      
      // Check if user should receive this notification
      const shouldReceive = postData.isPublic || 
                           postData.audience.includes(userRole) ||
                           postData.audience.includes('public')
      
      if (shouldReceive) {
        const notificationRef = doc(collection(db, "notifications"))
        batch.set(notificationRef, {
          userId: userDoc.id,
          postId: postId,
          title: postData.title,
          content: postData.content.length > 100 
                  ? postData.content.substring(0, 100) + "..." 
                  : postData.content,
          type: "info_post",
          isRead: false,
          createdAt: serverTimestamp()
        })
      }
    })
    
    // Also get team users (workers) if "worker" is in the audience
    if (postData.isPublic || postData.audience.includes('worker') || postData.audience.includes('public')) {
      const teamsSnapshot = await getDocs(collection(db, "teams"))
      
      teamsSnapshot.docs.forEach((teamDoc) => {
        const teamData = teamDoc.data()
        
        // Create notification for each team (workers will access via team session)
        const notificationRef = doc(collection(db, "notifications"))
        batch.set(notificationRef, {
          userId: teamDoc.id, // Use team ID as userId for workers
          postId: postId,
          title: postData.title,
          content: postData.content.length > 100 
                  ? postData.content.substring(0, 100) + "..." 
                  : postData.content,
          type: "info_post",
          isRead: false,
          createdAt: serverTimestamp(),
          isTeamNotification: true // Flag to identify team notifications
        })
      })
    }
    
    await batch.commit()
  } catch (error) {
    console.error("Error creating notifications:", error)
    throw error
  }
}

export const getUserNotifications = async (userId: string) => {
  try {
    const notificationsSnapshot = await getDocs(
      query(
        collection(db, "notifications"),
        where("userId", "==", userId),
        orderBy("createdAt", "desc")
      )
    )
    return notificationsSnapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }))
  } catch (error) {
    console.error("Error getting user notifications:", error)
    return []
  }
}

export const markNotificationAsRead = async (notificationId: string) => {
  try {
    await updateDoc(doc(db, "notifications", notificationId), {
      isRead: true,
      readAt: serverTimestamp()
    })
  } catch (error) {
    console.error("Error marking notification as read:", error)
    throw error
  }
}

export const getUnreadNotificationCount = async (userId: string) => {
  try {
    const notificationsSnapshot = await getDocs(
      query(
        collection(db, "notifications"),
        where("userId", "==", userId),
        where("isRead", "==", false)
      )
    )
    return notificationsSnapshot.docs.length
  } catch (error) {
    console.error("Error getting unread notification count:", error)
    return 0
  }
}

// Real-time notification listener
export const subscribeToNotifications = (userId: string, callback: (notifications: any[]) => void) => {
  const notificationsRef = collection(db, "notifications")
  
  // Fetch all notifications and filter locally to avoid index requirements
  return onSnapshot(
    notificationsRef,
    (snapshot) => {
      const allNotifications = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }))
      
      // Filter for current user and sort locally
      const userNotifications = allNotifications
        .filter((notification: any) => notification.userId === userId)
        .sort((a: any, b: any) => {
          const aTime = a.createdAt?.toDate ? a.createdAt.toDate() : new Date(a.createdAt)
          const bTime = b.createdAt?.toDate ? b.createdAt.toDate() : new Date(b.createdAt)
          return bTime.getTime() - aTime.getTime()
        })
      
      callback(userNotifications)
    },
    (error) => {
      console.error("Error in notifications subscription:", error)
      callback([])
    }
  )
}
