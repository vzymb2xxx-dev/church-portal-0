import { useOutletContext, useNavigate, useParams } from 'react-router-dom'
import { DepartmentPage, type DeptTabGroup } from '../lib/DepartmentPage'
import { GraduationCap, CheckSquare, BookOpen } from 'lucide-react'
import { MonitoringSheet, LessonsManager } from './DiscipleshipPage'
import { useAccent } from '../lib/ui'
import type { Member } from '../lib/api'

type OutletContext = {
  token: string
  user: { role: string }
  members: Member[]
  refreshMembers: () => void
}

export function NewLifeJourneyPage() {
  useAccent()
  const { token } = useOutletContext<OutletContext>()
  const { tab = 'monitoring' } = useParams<{ tab: string }>()
  const navigate = useNavigate()

  const tabGroups: DeptTabGroup[] = [
    {
      items: [
        { key: 'monitoring', label: 'Student Monitoring', icon: CheckSquare },
        { key: 'lessons', label: 'Lesson Catalog', icon: BookOpen },
      ],
    },
  ]

  return (
    <DepartmentPage
      title="New Life Journey"
      subtitle="NLJ student tracking and lesson catalog"
      coordinator="Claire Jose"
      icon={GraduationCap}
      tabGroups={tabGroups}
      activeTab={tab}
      onTabChange={(key) => navigate(`/admin/nlj/${key}`)}
    >
      {tab === 'monitoring' ? (
        <MonitoringSheet token={token} />
      ) : (
        <LessonsManager token={token} />
      )}
    </DepartmentPage>
  )
}
