import { useEffect, useMemo, useReducer, useRef, useState, type CSSProperties } from 'react'
import { Corridor } from './components/Corridor'
import { Cosmos } from './components/Cosmos'
import { AtelierMachine } from './components/AtelierMachine'
import { DartMachine } from './components/DartMachine'
import { ExhibitDialog } from './components/ExhibitDialog'
import { ExhibitList } from './components/ExhibitList'
import { Header } from './components/Header'
import { Intro } from './components/Intro'
import { Notebook } from './components/Notebook'
import { TOUR_NAME, TourBar } from './components/TourBar'
import { ServiceBar } from './components/ServiceBar'
import { AskLune, Challenge } from './components/AskLune'
import { Room } from './components/Room'
import { useServices } from './services/Services'
import { useI18n } from './i18n/I18n'
import { eraSky, YEAR_MIN } from './design/era'
import { prefersMoreContrast, watchMoreContrast } from './design/prefs'
import { useStopwatch } from './useStopwatch'
import { SoundProvider, useSound } from './sound/SoundProvider'
import type { ExhibitId } from './content/types'
import { TOURS, isLastStop, nextStop, stepOf, type TourId } from './content/tours'
import { decode, fragmentFor } from './code'
import { initialState, reducer, type Action } from './museum'

function phoneFirst(): boolean {
  return typeof window.matchMedia === 'function' && window.matchMedia('(max-width: 700px)').matches
}

function gotoNotebook() {
  const heading = document.getElementById('carnet-title')
  heading?.scrollIntoView?.({ block: 'start' })
  heading?.focus({ preventScroll: true })
}

function visitFromUrl() {
  return decode(window.location.hash)
}

export function App() {
  return (
    <SoundProvider>
      <Museum />
    </SoundProvider>
  )
}

function Museum() {
  const { t } = useI18n()
  const { play } = useSound()
  const { countKeep } = useServices()
  const [replayed, setReplayed] = useState(() => visitFromUrl() !== null)
  const [entered, setEntered] = useState(replayed)
  const arrivedByCode = useRef(replayed)
  const [easy, setEasy] = useState(prefersMoreContrast)
  const [year, setYear] = useState(YEAR_MIN)
  const [view, setView] = useState<'corridor' | 'list'>(() => (phoneFirst() ? 'list' : 'corridor'))
  const [focusId, setFocusId] = useState<ExhibitId | null>(null)
  const [openId, setOpenId] = useState<ExhibitId | null>(null)
  const [tourId, setTourId] = useState<TourId | null>(null)
  const [flipFirst, setFlipFirst] = useState(false)
  const tour = tourId ? TOURS[tourId] : null
  const [museum, rawDispatch] = useReducer(reducer, initialState, (init) => {
    const visit = visitFromUrl()
    return visit ? reducer(init, { type: 'restore', visit }) : init
  })
  const machineFor = (id: ExhibitId | null) =>
    id === 'dart' ? (
      <DartMachine onImpact={() => play('thud')} />
    ) : id === 'parapluie' ? (
      <AtelierMachine invention={museum.invention} onBuild={(invention) => {
          dispatch({ type: 'invent', invention })
          play('chime')
        }}
      />
    ) : undefined
  const openFree = (id: ExhibitId) => {
    setFlipFirst(false)
    setOpenId(id)
  }
  const startTour = (id: TourId) => {
    setTourId(id)
    setFlipFirst(TOURS[id].hiddenFirst)
    const first = TOURS[id].stops[0]
    if (first) setOpenId(first)
  }
  const closeDialog = () => {
    // The last stop ends the tour.
    if (tour && openId && isLastStop(tour, openId)) setTourId(null)
    setOpenId(null)
  }
  const tourFooter = () => {
    if (!tour || !openId) return undefined
    const step = stepOf(tour, openId)
    if (step === null) return undefined
    const next = nextStop(tour, openId)
    return (
      <>
        <p className="src tourline">
          {t('tourStepLine', { name: t(TOUR_NAME[tour.id]), n: step, total: tour.stops.length })}
        </p>
        {next ? (
          <button
            type="button"
            className="btn alt"
            onClick={() => {
              setFlipFirst(tour.hiddenFirst)
              setOpenId(next)
            }}
          >
            {t('tourNext')}
          </button>
        ) : (
          <span className="src">{t('tourEnd')}</span>
        )}
      </>
    )
  }
  const kept = useMemo(() => new Set(museum.kept), [museum.kept])
  const seconds = useStopwatch()

  // Keeping the last exhibit closes it and opens the notebook.
  const dispatch = (action: Action) => {
    rawDispatch(action)
    if (action.type === 'keep') countKeep(action.id)
    if (action.type === 'keep' && action.id === 'musee') {
      setOpenId(null)
      setGoNotebook(true)
      if (tour && isLastStop(tour, 'musee')) setTourId(null)
    }
  }
  const [goNotebook, setGoNotebook] = useState(false)
  useEffect(() => {
    if (goNotebook) {
      gotoNotebook()
      setGoNotebook(false)
    }
  }, [goNotebook])
  const sky = eraSky(year)

  // Asking for more contrast turns Lire facilement on by itself.
  useEffect(() => watchMoreContrast(() => setEasy(true)), [])

  // The URL fragment carries the replay code. Nothing else leaves the page.
  useEffect(() => {
    const fragment = fragmentFor({ kept: museum.kept, invention: museum.invention })
    const next = `${window.location.pathname}${window.location.search}${fragment}`
    window.history.replaceState(null, '', next)
  }, [museum.kept, museum.invention])

  useEffect(() => {
    const onHash = () => {
      const visit = visitFromUrl()
      if (!visit) return
      rawDispatch({ type: 'restore', visit })
      setReplayed(true)
      setEntered(true)
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  useEffect(() => {
    if (arrivedByCode.current) gotoNotebook()
  }, [])

  useEffect(() => {
    if (arrivedByCode.current) {
      arrivedByCode.current = false
      return
    }
    if (entered) document.getElementById(view === 'corridor' ? 'year' : 'list-title')?.focus()
  }, [entered, view])

  return (
    <div className={easy ? 'app easy' : 'app'} style={{ '--sky1': sky.sky1, '--sky2': sky.sky2 } as CSSProperties}>
      <a className="skip" href="#main">
        {t('skip')}
      </a>
      <Cosmos year={year} easy={easy} />
      <Header seconds={seconds} easy={easy} onEasy={() => setEasy(!easy)} />
      <main id="main" tabIndex={-1}>
        <ServiceBar />
        {!entered ? (
          <Intro onEnter={() => setEntered(true)} />
        ) : (
          <div id="hall">
            <div className="memory" aria-hidden="true">
              {Array.from({ length: 12 }, (_, i) => (
                <i key={i} className={i < museum.kept.length ? 'on' : undefined} />
              ))}
            </div>
            <TourBar active={tourId} onStart={startTour} onFree={() => setTourId(null)} />
            <div className="tours">
              <button type="button" className="tog" onClick={() => setView(view === 'corridor' ? 'list' : 'corridor')}>
                {view === 'corridor' ? t('showList') : t('showCorridor')}
              </button>
              <button type="button" className="tog" onClick={gotoNotebook}>
                {t('notebookGoto')}
              </button>
            </div>
            {view === 'corridor' ? (
              <Corridor year={year} onYear={setYear} onOpen={openFree} kept={kept} focusId={focusId} onFocusStop={setFocusId} tourStops={tour?.stops} />
            ) : (
              <ExhibitList onOpen={openFree} kept={kept} tourStops={tour?.stops} />
            )}
            <Notebook state={museum} seconds={seconds} replayed={replayed} />
          </div>
        )}
      </main>
      {openId ? <ExhibitDialog key={openId} id={openId} state={museum} dispatch={dispatch} onClose={closeDialog} machine={machineFor(openId)} challenge={<Challenge id={openId} />} extra={<><AskLune id={openId} />{openId === 'musee' ? <Room invention={museum.invention} /> : null}</>} startFlipped={flipFirst} footer={tourFooter()} /> : null}
    </div>
  )
}
