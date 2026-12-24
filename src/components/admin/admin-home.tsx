'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { landingPathFor } from '@/configs/admin-access'
import { ADMIN_HOME } from '@/configs/navigation'
import { ManagementDashboard } from './management-dashboard'

export function AdminHome() {
  const router = useRouter()
  const { data: session } = useSession()
  const landing = session?.user ? landingPathFor(session.user.roles) : ADMIN_HOME

  useEffect(() => {
    if (landing !== ADMIN_HOME) router.replace(landing)
  }, [landing, router])

  return landing === ADMIN_HOME ? <ManagementDashboard /> : null
}
