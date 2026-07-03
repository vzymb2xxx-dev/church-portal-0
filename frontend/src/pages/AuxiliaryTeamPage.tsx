import { useState, useEffect, useCallback } from 'react'
import { useParams, useOutletContext, useNavigate } from 'react-router-dom'
import {
  fetchMinistries,
  createMinistry,
  type Ministry,
  type Member,
} from '../lib/api'
import {
  useToast,
  useAccent,
  EmptyState,
  ErrorBanner,
  Skeleton,
  ComingSoon,
} from '../lib/ui'
import { Shield } from 'lucide-react'
import {
  TeamRosterCard,
  TECHNICAL_TEAMS,
  ENVIRONMENTAL_TEAMS,
  ASSOCIATION_TEAMS,
  type TeamMetadata,
} from './AuxiliaryPage'
import { MinistryRosterModal } from './AuxiliaryPage'

type OutletContext = {
  token: string
  user: { role: string }
  members: Member[]
  refreshMembers: () => void
}

const TEAM_SLUG_MAP: Record<string, TeamMetadata> = {
  worship:     TECHNICAL_TEAMS[0],
  media:       TECHNICAL_TEAMS[1],
  electrical:  TECHNICAL_TEAMS[2],
  ushering:    ENVIRONMENTAL_TEAMS[0],
  kitchen:     ENVIRONMENTAL_TEAMS[1],
  marshal:     ENVIRONMENTAL_TEAMS[2],
  arts:        ENVIRONMENTAL_TEAMS[3],
  landscaping: ENVIRONMENTAL_TEAMS[4],
  building:    ENVIRONMENTAL_TEAMS[5],
  brotherhood: ASSOCIATION_TEAMS[0],
  womens:      ASSOCIATION_TEAMS[1],
  youngpro:    ASSOCIATION_TEAMS[2],
  youth:       ASSOCIATION_TEAMS[3],
  kids:        ASSOCIATION_TEAMS[4],
}

export function AuxiliaryTeamPage() {
  useAccent()
  const { dept, team } = useParams<{ dept: string; team: string }>()
  const { token } = useOutletContext<OutletContext>()
  const navigate = useNavigate()

  const teamMeta = team ? TEAM_SLUG_MAP[team] : undefined

  const [dbMinistries, setDbMinistries] = useState<Ministry[]>([])
  const [loading, setLoading] = useState(true)
  const [initializing, setInitializing] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [selectedMinistryId, setSelectedMinistryId] = useState<number | null>(null)

  const { toast, toastElements } = useToast()

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const list = await fetchMinistries(token)
      setDbMinistries(list.data)
    } catch {
      setError('Failed to load ministry links from database.')
    } finally {
      setLoading(false)
    }
  }, [token])

  useEffect(() => { load() }, [load])

  if (!teamMeta) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <EmptyState
          title="Team not found"
          description="This team does not exist."
          actionLabel="Go to Auxiliary"
          onAction={() => navigate('/auxiliary/technical/worship')}
        />
      </div>
    )
  }

  const handleInitialize = async (t: TeamMetadata) => {
    setInitializing(t.dbName)
    try {
      await createMinistry(token, {
        name: t.dbName,
        description: t.description,
      })
      toast(`${t.name} linked in database!`)
      load()
    } catch {
      setError(`Failed to link ${t.name} in database.`)
    } finally {
      setInitializing(null)
    }
  }

  // Dept label for subtitle
  const deptLabel =
    dept === 'technical'
      ? 'Technical Department'
      : dept === 'environmental'
        ? 'Environmental Department'
        : 'Church Associations'

  return (
    <div className="space-y-6">
      {toastElements}

      {/* Page Header */}
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-light">
          <Shield size={22} strokeWidth={1.5} className="text-primary-text" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-ink">{teamMeta.name}</h1>
          <p className="text-xs text-muted">
            {deptLabel} · Coordinator: {teamMeta.coordinator}
          </p>
        </div>
      </div>

      {error && <ErrorBanner message={error} onDismiss={() => setError('')} />}

      {loading ? (
        <Skeleton className="h-48" />
      ) : (
        <TeamRosterCard
          team={teamMeta}
          dbMinistries={dbMinistries}
          token={token}
          initializing={initializing}
          onInitialize={handleInitialize}
          onRosterOpen={setSelectedMinistryId}
        />
      )}

      <ComingSoon
        title={teamMeta.name}
        description="Department-specific tools for this team will be built here."
        coordinator={teamMeta.coordinator}
      />

      {selectedMinistryId && (
        <MinistryRosterModal
          ministryId={selectedMinistryId}
          token={token}
          onClose={() => {
            setSelectedMinistryId(null)
            load()
          }}
        />
      )}
    </div>
  )
}
