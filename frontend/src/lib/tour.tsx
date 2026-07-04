import React, { createContext, useContext, useState, useEffect, useRef } from 'react'
import { X } from 'lucide-react'

export interface TourStep {
  targetId: string
  title: string
  body: string
  placement: 'top' | 'bottom' | 'left' | 'right'
}

export interface Tour {
  id: string
  title: string
  description: string
  steps: TourStep[]
}

export const TOURS: Tour[] = [
  {
    id: 'add-member',
    title: 'Add your first member',
    description: 'Learn how to register a member, assign them to a group, and track their growth.',
    steps: [
      {
        targetId: 'nav-members',
        title: 'Go to Members Page',
        body: 'Click here to navigate to the Members management section.',
        placement: 'bottom'
      },
      {
        targetId: 'add-member-btn',
        title: 'Create a Member Record',
        body: 'Click "Add Member" to open the registration form.',
        placement: 'bottom'
      },
      {
        targetId: 'member-name-input',
        title: 'Enter Member Name',
        body: 'Type their full name here so pastors and leaders can recognize them.',
        placement: 'bottom'
      },
      {
        targetId: 'member-status-select',
        title: 'Set Their Status',
        body: 'Categorize them as a Visitor, Attendee, or official Member.',
        placement: 'bottom'
      }
    ]
  },
  {
    id: 'check-health',
    title: 'Check church health & stats',
    description: 'Learn how to filter indicators and check growth stage pipeline.',
    steps: [
      {
        targetId: 'nav-dashboard',
        title: 'Go to Dashboard',
        body: 'Open the main dashboard to view high-level metrics.',
        placement: 'bottom'
      },
      {
        targetId: 'kpi-members',
        title: 'Total Member KPI',
        body: 'See total active members vs visitors at a glance.',
        placement: 'bottom'
      },
      {
        targetId: 'chart-status',
        title: 'Status Distribution',
        body: 'This chart shows your church distribution breakdown.',
        placement: 'top'
      }
    ]
  }
]

interface TourContextType {
  activeTour: Tour | null
  currentStepIndex: number
  seenTours: string[]
  startTour: (tourId: string) => void
  nextStep: () => void
  prevStep: () => void
  endTour: () => void
  dismissTour: (tourId: string) => void
}

const TourContext = createContext<TourContextType | undefined>(undefined)

export function useTour() {
  const context = useContext(TourContext)
  if (!context) throw new Error('useTour must be used within a TourProvider')
  return context
}

export function TourProvider({ children }: { children: React.ReactNode }) {
  const [activeTour, setActiveTour] = useState<Tour | null>(null)
  const [currentStepIndex, setCurrentStepIndex] = useState(0)
  const [seenTours, setSeenTours] = useState<string[]>(() => {
    const saved = localStorage.getItem('church_portal_seen_tours')
    return saved ? JSON.parse(saved) : []
  })

  const startTour = (tourId: string) => {
    const tour = TOURS.find(t => t.id === tourId)
    if (tour) {
      setActiveTour(tour)
      setCurrentStepIndex(0)
    }
  }

  const nextStep = () => {
    if (activeTour && currentStepIndex < activeTour.steps.length - 1) {
      setCurrentStepIndex(prev => prev + 1)
    } else {
      endTour()
    }
  }

  const prevStep = () => {
    if (currentStepIndex > 0) {
      setCurrentStepIndex(prev => prev - 1)
    }
  }

  const endTour = () => {
    if (activeTour) {
      const updated = [...seenTours, activeTour.id]
      const unique = Array.from(new Set(updated))
      setSeenTours(unique)
      localStorage.setItem('church_portal_seen_tours', JSON.stringify(unique))
      setActiveTour(null)
    }
  }

  const dismissTour = (tourId: string) => {
    const updated = [...seenTours, tourId]
    const unique = Array.from(new Set(updated))
    setSeenTours(unique)
    localStorage.setItem('church_portal_seen_tours', JSON.stringify(unique))
  }

  return (
    <TourContext.Provider value={{ activeTour, currentStepIndex, seenTours, startTour, nextStep, prevStep, endTour, dismissTour }}>
      {children}
      {activeTour && (
        <TourOverlay
          step={activeTour.steps[currentStepIndex]}
          stepIndex={currentStepIndex}
          totalSteps={activeTour.steps.length}
          onNext={nextStep}
          onPrev={prevStep}
          onEnd={endTour}
        />
      )}
    </TourContext.Provider>
  )
}

function TourOverlay({
  step,
  stepIndex,
  totalSteps,
  onNext,
  onPrev,
  onEnd
}: {
  step: TourStep
  stepIndex: number
  totalSteps: number
  onNext: () => void
  onPrev: () => void
  onEnd: () => void
}) {
  const [style, setStyle] = useState<React.CSSProperties>({ display: 'none' })
  const popoverRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const updatePosition = () => {
      const el = document.querySelector(`[data-tour-id="${step.targetId}"]`)
      if (!el) {
        // Fallback: centered overlay if target not found
        setStyle({
          position: 'fixed',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          zIndex: 9999,
          animation: 'tourFadeIn 0.2s ease-out'
        })
        return
      }

      const rect = el.getBoundingClientRect()
      const scrollY = window.scrollY
      const scrollX = window.scrollX

      let top = 0
      let left = 0

      // Simplistic smart popover positioning
      if (step.placement === 'bottom') {
        top = rect.bottom + scrollY + 8
        left = rect.left + scrollX + rect.width / 2
      } else if (step.placement === 'top') {
        top = rect.top + scrollY - 8
        left = rect.left + scrollX + rect.width / 2
      } else if (step.placement === 'left') {
        top = rect.top + scrollY + rect.height / 2
        left = rect.left + scrollX - 8
      } else {
        top = rect.top + scrollY + rect.height / 2
        left = rect.right + scrollX + 8
      }

      setStyle({
        position: 'absolute',
        top: `${top}px`,
        left: `${left}px`,
        zIndex: 9999,
        transform: step.placement === 'bottom' || step.placement === 'top' ? 'translateX(-50%)' : 'translateY(-50%)',
        animation: 'tourFadeIn 0.2s ease-out'
      })

      // Scroll into view gently
      el.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }

    updatePosition()
    window.addEventListener('resize', updatePosition)
    window.addEventListener('scroll', updatePosition)
    return () => {
      window.removeEventListener('resize', updatePosition)
      window.removeEventListener('scroll', updatePosition)
    }
  }, [step])

  // Key handlers
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onEnd()
      } else if (e.key === 'ArrowRight') {
        onNext()
      } else if (e.key === 'ArrowLeft') {
        onPrev()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onNext, onPrev, onEnd])

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-ink/30 z-[9998] transition-opacity"
        style={{ animation: 'tourBackdropIn 0.2s ease-out' }}
        onClick={onEnd}
      />

      {/* Popover */}
      <div
        ref={popoverRef}
        style={style}
        className="w-80 rounded-xl border border-surface-border bg-bg p-5 shadow-xl text-ink"
        role="dialog"
        aria-modal="true"
        aria-labelledby="tour-title"
      >
        <div className="flex justify-between items-start mb-2">
          <span className="text-[10px] uppercase tracking-wider text-muted font-bold">
            Step {stepIndex + 1} of {totalSteps}
          </span>
          <button
            onClick={onEnd}
            className="text-muted hover:text-ink transition p-0.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-focus-ring"
            aria-label="Skip Tour"
          >
            <X size={18} strokeWidth={1.5} aria-hidden="true" />
          </button>
        </div>
        <h3 id="tour-title" className="text-sm font-semibold mb-1">{step.title}</h3>
        <p className="text-xs text-muted mb-4 leading-relaxed">{step.body}</p>
        <div className="flex justify-between items-center">
          <button
            onClick={onPrev}
            disabled={stepIndex === 0}
            className="text-xs text-muted hover:text-ink transition font-medium disabled:opacity-30 disabled:pointer-events-none"
          >
            Back
          </button>
          <button
            onClick={onNext}
            className="bg-primary hover:bg-primary-hover text-bg text-xs font-semibold px-3 py-1.5 rounded-lg transition"
          >
            {stepIndex === totalSteps - 1 ? 'Finish' : 'Next'}
          </button>
        </div>
      </div>
    </>
  )
}
