import { useState, useEffect, useCallback } from 'react'
import { useParams, useOutletContext, useNavigate } from 'react-router-dom'
import {
  fetchMinistries,
  createMinistry,
  type Ministry,
} from '../lib/api'
import {
  useToast,
  useAccent,
  EmptyState,
  ErrorBanner,
  Skeleton,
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
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-light shrink-0">
          <Shield size={22} strokeWidth={1.5} className="text-primary-text" />
        </div>
        <div className="min-w-0 flex-1">
          <h1 className="text-xl font-bold text-ink">{teamMeta.name}</h1>
          <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1">
            <p className="text-xs text-muted">{deptLabel} · {teamMeta.description}</p>
            {teamMeta.coordinator && (
              <span className="inline-flex items-center gap-1 rounded-full border border-surface-border bg-surface px-2.5 py-0.5 text-[10px] font-medium text-muted">
                Coor.: <span className="text-ink">{teamMeta.coordinator}</span>
              </span>
            )}
          </div>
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
