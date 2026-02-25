'use client'

import { useState } from 'react'
import { ArrowLeft, X } from 'lucide-react'

type Domain = 'All' | 'Cooking' | 'GRWM' | 'Fitness' | 'Vlog' | 'Talking Head' | 'Custom'

interface Template {
  id: string
  domain: Exclude<Domain, 'All'>
  name: string
  description: string
  pill?: string
  icon: string
  gradient: string
  featured?: boolean
  beta?: boolean
  setupNote?: string
  hideDialogueMode?: boolean
  hideStoryDriver?: boolean
  alwaysShowPacing?: boolean
  isCustom?: boolean
}

const TEMPLATES: Template[] = [
  // Cooking
  { id: 'cooking-hero', domain: 'Cooking', name: 'Recipe Video', description: 'Open with shots of the final plating, then cut back through the full cooking process', pill: 'Result First', icon: '🍽️', gradient: 'linear-gradient(135deg, #d62828, #e76f51)', featured: true },
  { id: 'cooking-linear', domain: 'Cooking', name: 'Recipe Video', description: 'Every step, start to finish, in order', pill: 'Start to Finish', icon: '🔪', gradient: 'linear-gradient(135deg, #e85d04, #f48c06)' },
  { id: 'cooking-hook', domain: 'Cooking', name: 'Recipe Video', description: 'Fast shots of the best moments — sizzle, chop, plate — then into the full process', pill: 'Quick Cut Hook', icon: '⚡', gradient: 'linear-gradient(135deg, #7209b7, #f72585)' },
  // GRWM
  { id: 'grwm-arc', domain: 'GRWM', name: 'Get Ready With Me', description: 'Show the finished look upfront, then take them through the full routine', pill: 'Reveal First', icon: '💄', gradient: 'linear-gradient(135deg, #f72585, #b5179e)' },
  { id: 'grwm-linear', domain: 'GRWM', name: 'Get Ready With Me', description: 'Complete getting-ready process from first skincare step to final outfit', pill: 'Start to Finish', icon: '📅', gradient: 'linear-gradient(135deg, #c77dff, #7b2fbe)' },
  // Fitness
  { id: 'fitness-linear', domain: 'Fitness', name: 'Workout', description: 'Full workout in chronological order', pill: 'Start to Finish', icon: '💪', gradient: 'linear-gradient(135deg, #4361ee, #3a0ca3)' },
  { id: 'fitness-hook', domain: 'Fitness', name: 'Workout', description: 'High-energy opening montage of your best reps and moments, then the full workout', pill: 'Quick Cut Hook', icon: '🔥', gradient: 'linear-gradient(135deg, #0077b6, #00b4d8)' },
  // Vlog
  { id: 'vlog-vo', domain: 'Vlog', name: 'Day in the Life', description: 'Upload your visual footage and a voice recording — Clik polishes the voiceover and strings out visuals for you to overlay', pill: 'Visuals + Voiceover', icon: '🎥', gradient: 'linear-gradient(135deg, #480ca8, #7209b7)', beta: true, hideStoryDriver: true, alwaysShowPacing: true, setupNote: 'Record your voiceover on your iPhone and upload it alongside your visual footage. Clik will remove bad takes, cut the voiceover together, and give you a stringout of matching visuals to overlay at your own pace.' },
  { id: 'vlog-linear', domain: 'Vlog', name: 'Day in the Life', description: 'Chronological, morning to night, exactly as it happened', pill: 'Start to Finish', icon: '📷', gradient: 'linear-gradient(135deg, #f77f00, #fcbf49)' },
  { id: 'vlog-hero', domain: 'Vlog', name: 'Day in the Life', description: 'Open with a memorable line or moment from the day, then cut back to the start', pill: 'Quote Hook', icon: '⭐', gradient: 'linear-gradient(135deg, #e9c46a, #f4a261)' },
  { id: 'vlog-hook', domain: 'Vlog', name: 'Day in the Life', description: 'Open with 10 fast-paced highlights from across the day, then cut to the beginning', pill: 'Quick Cut Hook', icon: '🎬', gradient: 'linear-gradient(135deg, #e76f51, #e9c46a)' },
  // Talking Head
  { id: 'th-scripted', domain: 'Talking Head', name: 'Talking Head', description: 'Drop in your footage and script. Clik cuts to every talking point and trims the rest', pill: 'Scripted', icon: '📝', gradient: 'linear-gradient(135deg, #2d6a4f, #52b788)', hideDialogueMode: true },
  { id: 'th-unscripted', domain: 'Talking Head', name: 'The Yap', description: 'Clik cuts the stumbles, keeps the story — go from raw footage to a coherent final video', pill: 'Yap', icon: '🎙️', gradient: 'linear-gradient(135deg, #1b4332, #40916c)', hideDialogueMode: true },
  // Custom
  { id: 'custom', domain: 'Custom', name: 'Custom', description: 'Describe your own video in your own words', icon: '✏️', gradient: 'linear-gradient(135deg, #495057, #868e96)', isCustom: true },
]

const DOMAINS: Domain[] = ['All', 'Cooking', 'GRWM', 'Fitness', 'Vlog', 'Talking Head', 'Custom']

const DOMAIN_BADGE_COLORS: Record<string, string> = {
  Cooking: 'bg-orange-500/20 text-orange-400',
  GRWM: 'bg-pink-500/20 text-pink-400',
  Fitness: 'bg-blue-500/20 text-blue-400',
  Vlog: 'bg-yellow-500/20 text-yellow-400',
  'Talking Head': 'bg-green-500/20 text-green-400',
  Custom: 'bg-neutral-500/20 text-neutral-400',
}

function ToggleOption({
  selected,
  onClick,
  label,
  desc,
}: {
  selected: boolean
  onClick: () => void
  label: string
  desc: string
}) {
  return (
    <button
      onClick={onClick}
      className={`px-4 py-3 rounded-lg border text-left transition-all ${
        selected
          ? 'border-white/60 bg-white/10'
          : 'border-neutral-700 bg-neutral-800/50 hover:border-neutral-500'
      }`}
    >
      <div className={`font-medium text-sm ${selected ? 'text-white' : 'text-neutral-300'}`}>
        {label}
      </div>
      <div className={`text-xs mt-0.5 ${selected ? 'text-neutral-300' : 'text-neutral-400'}`}>{desc}</div>
    </button>
  )
}

function formatDuration(seconds: number) {
  if (seconds < 60) return `${seconds}s`
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return s === 0 ? `${m}m` : `${m}m ${s}s`
}

export default function BriefMockupPage() {
  const [activeDomain, setActiveDomain] = useState<Domain>('All')
  const [selectedTemplate, setSelectedTemplate] = useState<Template | null>(null)

  // Config state
  const [outputMode, setOutputMode] = useState<'timed' | 'stringout'>('timed')
  const [takeSelection, setTakeSelection] = useState<'best' | 'all'>('best')
  const [dialogueMode, setDialogueMode] = useState<'camera' | 'voiceover'>('camera')
  const [duration, setDuration] = useState(60)
  const [pacing, setPacing] = useState(2)
  const [notes, setNotes] = useState('')
  const [customText, setCustomText] = useState('')
  const [soundBites, setSoundBites] = useState('')
  const [visualMoments, setVisualMoments] = useState('')
  const [pacingIsCustom, setPacingIsCustom] = useState(false)

  const filteredTemplates = TEMPLATES.filter((t) => t.domain === activeDomain)

  const renderCard = (template: Template) => {
    const showStoryDriver = !template.hideDialogueMode && !template.isCustom && !template.hideStoryDriver
    return (
      <div
        key={template.id}
        className={`w-full flex-shrink-0 rounded-xl border transition-all overflow-hidden group ${
          template.featured
            ? 'border-amber-500/40 bg-amber-500/5 hover:border-amber-400/60 hover:bg-amber-500/10'
            : template.beta
            ? 'border-blue-500/40 bg-blue-500/5 hover:border-blue-400/60 hover:bg-blue-500/10'
            : 'border-neutral-800 bg-neutral-800/30 hover:border-neutral-600 hover:bg-neutral-800'
        }`}
      >
        <button
          onClick={() => setSelectedTemplate(template)}
          className="w-full text-left flex items-center gap-4 p-3"
        >
          <div
            className="w-14 h-14 rounded-lg flex items-center justify-center text-2xl flex-shrink-0"
            style={{ background: template.gradient }}
          >
            {template.icon}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <div className="text-white text-sm font-medium">{template.name}</div>
              {template.pill && (
                <span className={`text-xs px-2 py-0.5 rounded-full whitespace-nowrap ${DOMAIN_BADGE_COLORS[template.domain]}`}>
                  {template.pill}
                </span>
              )}
              {template.featured && (
                <span className="text-xs px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-400 whitespace-nowrap font-medium">
                  Highest Performing
                </span>
              )}
              {template.beta && (
                <span className="text-xs px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-400 whitespace-nowrap font-medium">
                  Beta
                </span>
              )}
            </div>
            <div className="text-neutral-400 text-xs mt-0.5 leading-snug">{template.description}</div>
          </div>
        </button>
        {showStoryDriver && (
          <div className="flex items-center gap-2 px-3 pb-3 pt-0.5">
            <span className="text-xs text-neutral-600 mr-0.5">Story Driver</span>
            <button
              onClick={() => { setDialogueMode('camera'); setSelectedTemplate(template) }}
              className="text-xs px-2.5 py-1 rounded-full border border-neutral-700 text-neutral-500 hover:border-white hover:text-white transition-all"
            >
              Dialogue Driven
            </button>
            <button
              onClick={() => { setDialogueMode('voiceover'); setSelectedTemplate(template) }}
              className="text-xs px-2.5 py-1 rounded-full border border-neutral-700 text-neutral-500 hover:border-white hover:text-white transition-all"
            >
              Visuals Driven
            </button>
          </div>
        )}
      </div>
    )
  }

  // ── Screen 2: Config ────────────────────────────────────────────────────────
  if (selectedTemplate) {
    // Pacing auto-derived from duration: √duration × 0.2, rounded to 1 decimal
    const autoPacing = Math.round(Math.sqrt(duration) * 2) / 10
    const displayPacing = pacingIsCustom ? pacing : autoPacing
    const showClipPacing =
      !selectedTemplate.isCustom &&
      !selectedTemplate.hideDialogueMode &&
      (
        selectedTemplate.alwaysShowPacing ||
        outputMode === 'stringout' ||
        dialogueMode === 'voiceover' ||
        (dialogueMode === 'camera' && visualMoments.trim() !== '')
      )

    return (
      <div className="min-h-screen bg-black flex items-center justify-center p-4">
        <div className="bg-neutral-900 rounded-xl w-full max-w-3xl border border-neutral-800 overflow-hidden flex flex-col" style={{ height: '680px' }}>
          {/* Header */}
          <div className="flex items-center gap-3 px-6 py-4 border-b border-neutral-800 flex-shrink-0">
            <button
              onClick={() => setSelectedTemplate(null)}
              className="text-neutral-400 hover:text-white transition-colors"
            >
              <ArrowLeft size={18} />
            </button>
            <span
              className={`text-xs font-medium px-2 py-0.5 rounded-full ${DOMAIN_BADGE_COLORS[selectedTemplate.domain]}`}
            >
              {selectedTemplate.domain}
            </span>
            <h2 className="text-white font-semibold">{selectedTemplate.name}</h2>
          </div>

          {/* Body */}
          <div className="px-6 py-5 space-y-6 overflow-y-auto flex-1">
            {/* Setup note — shown for beta/special templates */}
            {selectedTemplate.setupNote && (
              <div className="flex gap-3 px-4 py-3 rounded-lg bg-blue-500/10 border border-blue-500/20">
                <span className="text-blue-400 text-sm flex-shrink-0 mt-0.5">💡</span>
                <p className="text-sm text-blue-200/80 leading-relaxed">{selectedTemplate.setupNote}</p>
              </div>
            )}

            {selectedTemplate.isCustom ? (
              // ── Custom layout ────────────────────────────────────────────
              <>
                <div>
                  <div className="flex justify-between mb-2">
                    <label className="text-sm text-white font-medium">Target Duration</label>
                    <span className="text-sm text-neutral-400">{formatDuration(duration)}</span>
                  </div>
                  <input
                    type="range"
                    min={10}
                    max={600}
                    value={duration}
                    onChange={(e) => setDuration(Number(e.target.value))}
                    className="w-full h-1.5 bg-neutral-700 rounded-full appearance-none cursor-pointer accent-white"
                  />
                </div>

                <div>
                  <div className="flex justify-between mb-2">
                    <label className="text-sm text-white font-medium">Pacing</label>
                    <span className="text-sm text-neutral-400">{pacing.toFixed(1)}s per clip</span>
                  </div>
                  <input
                    type="range"
                    min={5}
                    max={50}
                    value={pacing * 10}
                    onChange={(e) => setPacing(Number(e.target.value) / 10)}
                    className="w-full h-1.5 bg-neutral-700 rounded-full appearance-none cursor-pointer accent-white"
                  />
                </div>

                <div>
                  <label className="text-sm text-white font-medium block mb-2">
                    Tell us about your video
                  </label>
                  <textarea
                    rows={5}
                    value={customText}
                    onChange={(e) => setCustomText(e.target.value)}
                    placeholder="Tell us about your video — what it's about, your goals, anything we should know."
                    className="w-full px-4 py-3 bg-neutral-800 border border-neutral-700 rounded-lg text-white text-sm placeholder:text-neutral-500 focus:outline-none focus:border-neutral-400 resize-none"
                  />
                </div>
              </>
            ) : (
              // ── Standard layout ──────────────────────────────────────────
              <>
                {/* Storyline Driver — hidden for Talking Head and dual-driver templates */}
                {!selectedTemplate.hideDialogueMode && !selectedTemplate.hideStoryDriver && (
                  <div>
                    <label className="text-sm text-white font-medium block mb-3">
                      Storyline Driver
                    </label>
                    <div className="grid grid-cols-2 gap-3">
                      <ToggleOption
                        selected={dialogueMode === 'camera'}
                        onClick={() => setDialogueMode('camera')}
                        label="Dialogue"
                        desc="For people who talk to camera while they film"
                      />
                      <ToggleOption
                        selected={dialogueMode === 'voiceover'}
                        onClick={() => setDialogueMode('voiceover')}
                        label="Visuals"
                        desc="For people who want to add a voiceover later"
                      />
                    </div>
                    {/* Contextual sub-input */}
                    <div className="mt-3">
                      <label className="text-xs text-neutral-400 block mb-1.5">
                        {dialogueMode === 'voiceover'
                          ? 'Any sound bites to include?'
                          : 'Any visual moments to look out for?'}{' '}
                        <span className="text-neutral-500">(optional)</span>
                      </label>
                      {dialogueMode === 'voiceover' ? (
                        <textarea
                          rows={2}
                          value={soundBites}
                          onChange={(e) => setSoundBites(e.target.value)}
                          placeholder="e.g. 'Let's make tacos', 'The moment I taste it...'"
                          className="w-full px-4 py-3 bg-neutral-800 border border-neutral-700 rounded-lg text-white text-sm placeholder:text-neutral-500 focus:outline-none focus:border-neutral-400 resize-none"
                        />
                      ) : (
                        <textarea
                          rows={2}
                          value={visualMoments}
                          onChange={(e) => setVisualMoments(e.target.value)}
                          placeholder="e.g. 'When I plate the dish', 'The moment I pull it out of the oven'"
                          className="w-full px-4 py-3 bg-neutral-800 border border-neutral-700 rounded-lg text-white text-sm placeholder:text-neutral-500 focus:outline-none focus:border-neutral-400 resize-none"
                        />
                      )}
                    </div>
                  </div>
                )}

                {/* Output Mode + sliders */}
                <div>
                  <label className="text-sm text-white font-medium block mb-3">Output Mode</label>
                  <div className="grid grid-cols-2 gap-3">
                    <ToggleOption
                      selected={outputMode === 'timed'}
                      onClick={() => setOutputMode('timed')}
                      label="Timed"
                      desc="Hit a specific target duration"
                    />
                    <ToggleOption
                      selected={outputMode === 'stringout'}
                      onClick={() => setOutputMode('stringout')}
                      label="Stringout"
                      desc="Include everything relevant, no time cap"
                    />
                  </div>

                  {/* Duration slider — Timed only */}
                  {outputMode === 'timed' && (
                    <div className="mt-4">
                      <div className="flex justify-between mb-2">
                        <label className="text-xs text-neutral-400">Target Duration</label>
                        <span className="text-xs text-neutral-400">{formatDuration(duration)}</span>
                      </div>
                      <input
                        type="range"
                        min={10}
                        max={600}
                        value={duration}
                        onChange={(e) => setDuration(Number(e.target.value))}
                        className="w-full h-1.5 bg-neutral-700 rounded-full appearance-none cursor-pointer accent-white"
                      />
                    </div>
                  )}

                  {/* Clip Pacing — directly below duration */}
                  {showClipPacing && (
                    <div className="mt-4">
                      <div className="flex justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <label className="text-xs text-neutral-400">Clip Pacing</label>
                          {outputMode === 'timed' && (
                            pacingIsCustom ? (
                              <button
                                onClick={() => setPacingIsCustom(false)}
                                className="text-xs text-neutral-500 hover:text-white transition-colors underline underline-offset-2"
                              >
                                Reset
                              </button>
                            ) : (
                              <span className="text-xs px-1.5 py-0.5 rounded bg-neutral-700 text-neutral-400">Auto</span>
                            )
                          )}
                        </div>
                        <span className="text-xs text-neutral-400">{displayPacing.toFixed(1)}s per clip</span>
                      </div>
                      <input
                        type="range"
                        min={5}
                        max={80}
                        value={Math.round(displayPacing * 10)}
                        onChange={(e) => { setPacingIsCustom(true); setPacing(Number(e.target.value) / 10) }}
                        className="w-full h-1.5 bg-neutral-700 rounded-full appearance-none cursor-pointer accent-white"
                      />
                      {outputMode === 'stringout' && (
                        <p className="text-xs text-neutral-500 mt-1.5">Overall length is implied — longer pacing means a longer video.</p>
                      )}
                    </div>
                  )}
                </div>

                {/* Take Selection */}
                <div>
                  <label className="text-sm text-white font-medium block mb-3">Take Selection</label>
                  <div className="grid grid-cols-2 gap-3">
                    <ToggleOption
                      selected={takeSelection === 'best'}
                      onClick={() => setTakeSelection('best')}
                      label="Best Take"
                      desc="Automatically pick the best version"
                    />
                    <ToggleOption
                      selected={takeSelection === 'all'}
                      onClick={() => setTakeSelection('all')}
                      label="All Takes"
                      desc="Include every take for manual review"
                    />
                  </div>
                </div>

                {/* Additional Notes */}
                <div>
                  <label className="text-sm text-white font-medium block mb-2">
                    Additional Notes{' '}
                    <span className="text-neutral-400 font-normal">(optional)</span>
                  </label>
                  <textarea
                    rows={3}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Any specific instructions, style preferences, or things to include or exclude..."
                    className="w-full px-4 py-3 bg-neutral-800 border border-neutral-700 rounded-lg text-white text-sm placeholder:text-neutral-500 focus:outline-none focus:border-neutral-400 resize-none"
                  />
                </div>
              </>
            )}
          </div>

          {/* Footer */}
          <div className="px-6 py-4 border-t border-neutral-800 flex-shrink-0">
            <button className="w-full bg-white text-black font-medium py-2.5 rounded-full hover:bg-neutral-200 transition-colors text-sm">
              Generate Brief
            </button>
          </div>
        </div>
      </div>
    )
  }

  // ── Screen 1: Domain + Template Selection ──────────────────────────────────
  return (
    <div className="min-h-screen bg-black flex items-center justify-center p-4">
      <div className="bg-neutral-900 rounded-xl w-full max-w-3xl border border-neutral-800 overflow-hidden flex flex-col" style={{ height: '680px' }}>
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-neutral-800 flex-shrink-0">
          <div>
            <h2 className="text-white font-semibold text-lg">What type of video do you want to make?</h2>
            <p className="text-neutral-400 text-sm mt-1">Select your video type and put in additional details.</p>
          </div>
          <button className="text-neutral-400 hover:text-white transition-colors ml-4 flex-shrink-0">
            <X size={20} />
          </button>
        </div>

        {/* Domain filter tabs */}
        <div className="px-6 pt-4 flex-shrink-0">
          <div className="flex gap-1 overflow-x-auto">
            {DOMAINS.map((domain) => (
              <button
                key={domain}
                onClick={() => setActiveDomain(domain)}
                className={`px-3 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-all ${
                  activeDomain === domain
                    ? 'bg-white text-black'
                    : 'text-neutral-400 hover:text-white hover:bg-neutral-800'
                }`}
              >
                {domain}
              </button>
            ))}
          </div>
        </div>

        {/* Template card list */}
        <div className="px-6 py-4 flex flex-col gap-4 overflow-y-auto flex-1">
          {activeDomain === 'All' ? (
            (DOMAINS.filter((d) => d !== 'All') as Exclude<Domain, 'All'>[]).map((domain) => (
              <div key={domain} className="flex flex-col gap-2">
                {/* Section header */}
                <div className="flex items-center gap-3">
                  <span className={`text-xs font-medium px-2 py-0.5 rounded-full flex-shrink-0 ${DOMAIN_BADGE_COLORS[domain]}`}>
                    {domain}
                  </span>
                  <div className="flex-1 h-px bg-neutral-800" />
                </div>
                {/* Cards for this domain */}
                <div className="flex flex-col gap-2">
                  {TEMPLATES.filter((t) => t.domain === domain).map((t) => renderCard(t))}
                </div>
              </div>
            ))
          ) : (
            filteredTemplates.map((t) => renderCard(t))
          )}
        </div>
      </div>
    </div>
  )
}
