import { useState, useEffect, useCallback } from 'react'
import { useParams, useOutletContext, useNavigate } from 'react-router-dom'
import {
  fetchMinistries,
  fetchMinistry,
  createMinistry,
  type Ministry,
  type MinistryDetail,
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
  MinistryJoinRequestModal,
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
  const { token, user } = useOutletContext<OutletContext>()
  const navigate = useNavigate()

  const teamMeta = team ? TEAM_SLUG_MAP[team] : undefined

  const [dbMinistries, setDbMinistries] = useState<Ministry[]>([])
  const [ministryDetail, setMinistryDetail] = useState<MinistryDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [initializing, setInitializing] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [selectedMinistryId, setSelectedMinistryId] = useState<number | null>(null)
  const [joinMinistry, setJoinMinistry] = useState<Ministry | null>(null)

  const { toast, toastElements } = useToast()

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const list = await fetchMinistries(token)
      setDbMinistries(list.data)
      const match = teamMeta
        ? list.data.find(m => m.name.toLowerCase() === teamMeta.dbName.toLowerCase())
        : null
      setMinistryDetail(match ? await fetchMinistry(token, match.id) : null)
    } catch {
      setError('Failed to load ministry links from database.')
    } finally {
      setLoading(false)
    }
  }, [token, teamMeta])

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
        <div className="space-y-4">
          <TeamRosterCard
            team={teamMeta}
            dbMinistries={dbMinistries}
            token={token}
            userRole={user.role}
            initializing={initializing}
            onInitialize={handleInitialize}
            onRosterOpen={setSelectedMinistryId}
            onJoinRequest={setJoinMinistry}
          />

          {ministryDetail && (
            <section className="rounded-xl border border-surface-border bg-bg p-5 shadow-card">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-sm font-semibold text-ink">Roster members</h2>
                  <p className="mt-0.5 text-xs text-muted">
                    {ministryDetail.members_count} active member{ministryDetail.members_count !== 1 ? 's' : ''} in {teamMeta.name}
                  </p>
                </div>
                {user.role === 'guest' ? (
                  <button
                    type="button"
                    onClick={() => setJoinMinistry(ministryDetail)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-bg transition hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring"
                  >
                    Request to Join
                  </button>
                ) : (
                  <button
                    onClick={() => setSelectedMinistryId(ministryDetail.id)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-primary-light px-3 py-2 text-xs font-semibold text-primary-text transition hover:bg-primary-light/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring"
                  >
                    Manage Roster
                  </button>
                )}
              </div>

              {ministryDetail.members.length === 0 ? (
                <p className="mt-4 rounded-lg border border-dashed border-surface-border bg-surface px-4 py-6 text-center text-sm text-muted">
                  No roster members yet.
                </p>
              ) : (
                <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {ministryDetail.members.map(member => (
                    <div key={member.id} className="rounded-lg border border-surface-border bg-surface px-3 py-2">
                      <p className="truncate text-sm font-medium text-ink">{member.name}</p>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-muted">
                        <span className="capitalize">{member.pivot.role}</span>
                        <span aria-hidden="true">·</span>
                        <span className="capitalize">{member.growth_stage.replace('_', ' ')}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}
        </div>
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
      {joinMinistry && (
        <MinistryJoinRequestModal
          ministry={joinMinistry}
          token={token}
          onClose={() => setJoinMinistry(null)}
        />
      )}
    </div>
  )
}
