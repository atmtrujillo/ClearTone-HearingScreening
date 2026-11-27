import { useEffect, useState } from 'react'
import { sharedAudioEngine } from './audio/AudioEngine'
import { LandingScreen } from './components/LandingScreen'
import { Layout } from './components/Layout'
import { HistoryView } from './components/results/HistoryView'
import { ResultsDashboard } from './components/results/ResultsDashboard'
import { EarSwitchScreen } from './components/test/EarSwitchScreen'
import { HighFreqCheck } from './components/test/HighFreqCheck'
import { PureToneTest } from './components/test/PureToneTest'
import { SetupWizard } from './components/wizard/SetupWizard'
import {
  deleteSession,
  generateSessionId,
  loadSessions,
  saveSession,
} from './storage/historyStore'
import type {
  AmbientNoiseResult,
  AppStage,
  CalibrationData,
  EarThresholds,
  HeadphoneSetup,
  HighFrequencyResult,
  TestSession,
  UserProfile,
  WizardStep,
} from './types/audiology'

export function App() {
  const [stage, setStage] = useState<AppStage>('landing')
  const [wizardStep, setWizardStep] = useState<WizardStep>('profile')

  const [profile, setProfile] = useState<UserProfile>({
    age: 35,
    sex: 'combined',
  })
  const [headphoneSetup, setHeadphoneSetup] =
    useState<HeadphoneSetup>('over-ear-anc-on')
  const [ambientNoise, setAmbientNoise] = useState<AmbientNoiseResult>({
    status: 'skipped',
    estimatedDbA: null,
  })
  const [calibration, setCalibration] = useState<CalibrationData>({
    referenceDbfs: -48,
    confirmed: false,
  })

  const [leftThresholds, setLeftThresholds] = useState<EarThresholds | null>(
    null,
  )
  const [rightThresholds, setRightThresholds] = useState<EarThresholds | null>(
    null,
  )
  const [leftFalseAlarms, setLeftFalseAlarms] = useState(0)
  const [rightFalseAlarms, setRightFalseAlarms] = useState(0)

  const [savedSessions, setSavedSessions] = useState<TestSession[]>(() =>
    loadSessions(),
  )
  const [activeSession, setActiveSession] = useState<TestSession | null>(null)
  const [initialCompareId, setInitialCompareId] = useState<string | null>(null)
  const [isGloballyMuted, setIsGloballyMuted] = useState(false)

  useEffect(() => {
    return () => {
      sharedAudioEngine.stopAll()
    }
  }, [])

  const showEmergencyMute =
    (stage === 'wizard' &&
      (wizardStep === 'stereo' || wizardStep === 'calibration')) ||
    stage === 'test-left' ||
    stage === 'test-right' ||
    stage === 'high-freq'

  const handleEmergencyMute = () => {
    sharedAudioEngine.stopAll()
    setIsGloballyMuted(true)
  }

  const handleStartNewScreening = () => {
    sharedAudioEngine.stopAll()
    setIsGloballyMuted(false)
    setWizardStep('profile')
    setLeftThresholds(null)
    setRightThresholds(null)
    setLeftFalseAlarms(0)
    setRightFalseAlarms(0)
    setStage('wizard')
  }

  const handleNavigateHome = () => {
    sharedAudioEngine.stopAll()
    setIsGloballyMuted(false)
    setStage('landing')
  }

  const handleOpenHistory = () => {
    sharedAudioEngine.stopAll()
    setIsGloballyMuted(false)
    setStage('history')
  }

  const handleLeftEarComplete = (
    thresholds: EarThresholds,
    falseAlarms: number,
  ) => {
    setLeftThresholds(thresholds)
    setLeftFalseAlarms(falseAlarms)
    setStage('ear-switch')
  }

  const handleRightEarComplete = (
    thresholds: EarThresholds,
    falseAlarms: number,
  ) => {
    setRightThresholds(thresholds)
    setRightFalseAlarms(falseAlarms)
    setStage('high-freq')
  }

  const handleHighFreqComplete = (hfResult: HighFrequencyResult) => {
    if (!leftThresholds || !rightThresholds) return

    const newSession: TestSession = {
      id: generateSessionId(),
      createdAt: new Date().toISOString(),
      profile: { ...profile },
      headphoneSetup,
      ambientNoise: { ...ambientNoise },
      calibration: { ...calibration },
      thresholds: {
        left: leftThresholds,
        right: rightThresholds,
      },
      highFrequency: hfResult,
      falseAlarms: {
        left: leftFalseAlarms,
        right: rightFalseAlarms,
      },
    }

    const updated = saveSession(newSession)
    setSavedSessions(updated)
    setActiveSession(newSession)
    setInitialCompareId(null)
    setStage('results')
  }

  const handleDeleteSession = (id: string) => {
    const updated = deleteSession(id)
    setSavedSessions(updated)
    if (activeSession?.id === id) {
      setActiveSession(updated[0] ?? null)
    }
  }

  return (
    <Layout
      stage={stage}
      showEmergencyMute={showEmergencyMute}
      isMuted={isGloballyMuted}
      savedCount={savedSessions.length}
      onEmergencyMute={handleEmergencyMute}
      onNavigateHome={handleNavigateHome}
      onOpenHistory={handleOpenHistory}
    >
      {stage === 'landing' && (
        <LandingScreen
          savedSessions={savedSessions}
          onStartScreening={handleStartNewScreening}
          onOpenHistory={handleOpenHistory}
          onOpenLatestResult={(session) => {
            setActiveSession(session)
            setInitialCompareId(null)
            setStage('results')
          }}
        />
      )}

      {stage === 'wizard' && (
        <SetupWizard
          step={wizardStep}
          profile={profile}
          headphoneSetup={headphoneSetup}
          ambientNoise={ambientNoise}
          calibration={calibration}
          isGloballyMuted={isGloballyMuted}
          onStepChange={setWizardStep}
          onProfileChange={setProfile}
          onHeadphoneChange={setHeadphoneSetup}
          onAmbientChange={setAmbientNoise}
          onCalibrationChange={setCalibration}
          onAudioStarted={() => setIsGloballyMuted(false)}
          onComplete={() => {
            sharedAudioEngine.stopAll()
            setIsGloballyMuted(false)
            setStage('test-left')
          }}
          onCancel={handleNavigateHome}
        />
      )}

      {stage === 'test-left' && (
        <PureToneTest
          key="left-ear"
          ear="left"
          referenceDbfs={calibration.referenceDbfs}
          isGloballyMuted={isGloballyMuted}
          onClearGlobalMute={() => setIsGloballyMuted(false)}
          onComplete={handleLeftEarComplete}
        />
      )}

      {stage === 'ear-switch' && (
        <EarSwitchScreen
          onContinueToRightEar={() => {
            setIsGloballyMuted(false)
            setStage('test-right')
          }}
        />
      )}

      {stage === 'test-right' && (
        <PureToneTest
          key="right-ear"
          ear="right"
          referenceDbfs={calibration.referenceDbfs}
          isGloballyMuted={isGloballyMuted}
          onClearGlobalMute={() => setIsGloballyMuted(false)}
          onComplete={handleRightEarComplete}
        />
      )}

      {stage === 'high-freq' && (
        <HighFreqCheck
          referenceDbfs={calibration.referenceDbfs}
          isGloballyMuted={isGloballyMuted}
          onClearGlobalMute={() => setIsGloballyMuted(false)}
          onComplete={handleHighFreqComplete}
        />
      )}

      {stage === 'results' && activeSession && (
        <ResultsDashboard
          session={activeSession}
          allSessions={savedSessions}
          initialCompareId={initialCompareId}
          onRetake={handleStartNewScreening}
          onOpenHistory={handleOpenHistory}
        />
      )}

      {stage === 'history' && (
        <HistoryView
          sessions={savedSessions}
          onOpenSession={(session, compareId) => {
            setActiveSession(session)
            setInitialCompareId(compareId ?? null)
            setStage('results')
          }}
          onDeleteSession={handleDeleteSession}
          onStartNew={handleStartNewScreening}
          onBackHome={handleNavigateHome}
        />
      )}
    </Layout>
  )
}

export default App
