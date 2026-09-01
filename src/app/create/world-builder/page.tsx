"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { PageContainer } from "@/components/ui/PageContainer";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { ConceptLearningLab } from "@/components/learning-lab/ConceptLearningLab";
import {
  LEARNING_CONCEPT_LIST,
  detectLearningConcept,
  looksLikeLearningRequest,
} from "@/lib/learning-lab/concepts";
import {
  DEFAULT_WORLD_BUILD,
  getWorldIdeaPreset,
  getWorldIdeaPresetPatch,
  isDarkFairyRequest,
  loadWorldBuild,
  needsOriginalityNudge,
  saveWorldBuild,
  type Accessory,
  type BodyShape,
  type CompanionType,
  type HeroRole,
  type HeroTrait,
  type WorldBuildDraft,
  type WorldChallenge,
  type WorldFeature,
  type WorldMood,
  type WorldSetting,
} from "@/lib/world-builder/model";

const CharacterPreview3D = dynamic(
  () =>
    import("@/components/world-builder/CharacterPreview3D").then(
      (module) => module.CharacterPreview3D,
    ),
  {
    ssr: false,
    loading: () => (
      <div className="grid h-[23rem] place-items-center rounded-card-lg bg-surface/80 text-ink-muted sm:h-[31rem]">
        Building your 3D character…
      </div>
    ),
  },
);

const ROLE_OPTIONS: { value: HeroRole; label: string; icon: string }[] = [
  { value: "explorer", label: "Explorer", icon: "🧭" },
  { value: "inventor", label: "Inventor", icon: "🛠️" },
  { value: "guardian", label: "Guardian", icon: "🛡️" },
  { value: "storyteller", label: "Storyteller", icon: "📖" },
];
const TRAIT_OPTIONS: { value: HeroTrait; label: string; icon: string }[] = [
  { value: "curious", label: "Curious", icon: "🔎" },
  { value: "brave", label: "Brave", icon: "🔥" },
  { value: "kind", label: "Kind", icon: "💛" },
  { value: "clever", label: "Clever", icon: "💡" },
];
const SHAPE_OPTIONS: { value: BodyShape; label: string }[] = [
  { value: "round", label: "Round & bouncy" },
  { value: "tall", label: "Tall & bold" },
  { value: "tiny", label: "Tiny & quick" },
];
const ACCESSORY_OPTIONS: { value: Accessory; label: string; icon: string }[] = [
  { value: "cape", label: "Cape", icon: "🦸" },
  { value: "crown", label: "Crown", icon: "👑" },
  { value: "goggles", label: "Goggles", icon: "🥽" },
  { value: "backpack", label: "Backpack", icon: "🎒" },
];
const COMPANION_OPTIONS: { value: CompanionType; label: string; icon: string }[] = [
  { value: "inventor", label: "Inventor buddy", icon: "🧑‍🔧" },
  { value: "animal", label: "Animal friend", icon: "🐾" },
  { value: "robot", label: "Helpful robot", icon: "🤖" },
  { value: "sprite", label: "Magic sprite", icon: "✨" },
];
const CHALLENGE_OPTIONS: { value: WorldChallenge; label: string; icon: string }[] = [
  { value: "restore-light", label: "Bring back the light", icon: "🌟" },
  { value: "help-city", label: "Help a floating city", icon: "🏙️" },
  { value: "solve-mystery", label: "Solve a strange mystery", icon: "🕵️" },
  { value: "protect-nature", label: "Protect a wild habitat", icon: "🌿" },
];
const SETTING_OPTIONS: { value: WorldSetting; label: string; icon: string }[] = [
  { value: "thorn-castle", label: "Thorn castle", icon: "🏰" },
  { value: "enchanted-forest", label: "Enchanted forest", icon: "🌲" },
  { value: "floating-city", label: "Floating city", icon: "☁️" },
  { value: "moonlit-lake", label: "Moonlit lake", icon: "🌙" },
];
const MOOD_OPTIONS: { value: WorldMood; label: string; icon: string }[] = [
  { value: "mysterious", label: "Mysterious", icon: "🌫️" },
  { value: "heroic", label: "Heroic", icon: "⚔️" },
  { value: "magical", label: "Magical", icon: "✨" },
  { value: "stormy", label: "Stormy", icon: "⛈️" },
];
const FEATURE_OPTIONS: { value: WorldFeature; label: string; icon: string }[] = [
  { value: "green-fire", label: "Green magic fire", icon: "🔥" },
  { value: "dragon", label: "Flying dragon", icon: "🐉" },
  { value: "portal", label: "Glowing portal", icon: "🌀" },
  { value: "waterfall", label: "Sky waterfall", icon: "💧" },
];
const COLORS = ["#ff5ca8", "#7c6cff", "#27d8e5", "#ffad32", "#55df91"];

const STEP_TITLES = [
  "What universe should we create?",
  "Meet your hero",
  "Give your hero a look",
  "Who joins the adventure?",
  "What challenge starts the story?",
];

type BuilderPhase = "character" | "world" | "learning";

export default function WorldBuilderPage() {
  const [draft, setDraft] = useState<WorldBuildDraft>(DEFAULT_WORLD_BUILD);
  const [hydrated, setHydrated] = useState(false);
  const [step, setStep] = useState(0);
  const [complete, setComplete] = useState(false);
  const [showBuild, setShowBuild] = useState(false);
  const [phase, setPhase] = useState<BuilderPhase>("character");
  const [worldComplete, setWorldComplete] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      setDraft(loadWorldBuild(window.localStorage));
      setHydrated(true);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (hydrated) saveWorldBuild(window.localStorage, draft);
  }, [draft, hydrated]);

  const originalityNudge = useMemo(
    () => needsOriginalityNudge(draft.idea),
    [draft.idea],
  );
  const darkFairy = isDarkFairyRequest(draft.idea);
  const learningConcept = useMemo(
    () => detectLearningConcept(draft.idea),
    [draft.idea],
  );

  function patch(values: Partial<WorldBuildDraft>) {
    setDraft((current) => ({ ...current, ...values }));
  }

  function next() {
    if (step === 0 && !draft.idea.trim()) {
      setError("Tell Nova one thing about the universe you want to create.");
      return;
    }
    if (step === 0 && learningConcept) {
      setError("");
      setPhase("learning");
      return;
    }
    if (step === 1 && !draft.heroName.trim()) {
      setError("Give your hero a name first.");
      return;
    }
    if (step === 3 && !draft.companionName.trim()) {
      setError("Give the companion a name first.");
      return;
    }
    setError("");
    if (step === STEP_TITLES.length - 1) {
      setComplete(true);
      return;
    }
    setStep((current) => current + 1);
  }

  if (!hydrated) {
    return (
      <PageContainer>
        <div className="grid min-h-[60vh] place-items-center text-ink-muted">
          Loading your character studio…
        </div>
      </PageContainer>
    );
  }

  if (phase === "learning" && learningConcept) {
    return (
      <PageContainer width="wide">
        <header className="mb-6">
          <p className="text-sm font-bold uppercase tracking-[0.16em] text-cyan-300">
            Nova Visual Learning Lab
          </p>
          <h1 className="mt-1 text-h1 text-ink">Understand {learningConcept.title} by changing it</h1>
          <p className="mt-2 max-w-3xl text-ink-muted">
            Predict first, control the visual model, then explain and apply the idea. Nova will not do the thinking for you.
          </p>
        </header>
        <ConceptLearningLab
          key={learningConcept.id}
          concept={learningConcept}
          onExit={() => setPhase("character")}
          onChooseAnother={() => {
            setDraft((current) => ({
              ...current,
              idea: "",
              ...getWorldIdeaPresetPatch(""),
            }));
            setStep(0);
            setComplete(false);
            setPhase("character");
          }}
        />
      </PageContainer>
    );
  }

  return (
    <PageContainer width="wide">
      <header className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-bold uppercase tracking-[0.16em] text-cyan-300">
            Nova World Builder
          </p>
          <h1 className="mt-1 text-h1 text-ink">
            {phase === "world"
              ? worldComplete
                ? `${draft.heroName}'s world is ready!`
                : `Build the world around ${draft.heroName}`
              : complete
                ? `${draft.heroName}'s character is alive!`
                : STEP_TITLES[step]}
          </h1>
          <p className="mt-2 max-w-2xl text-ink-muted">
            {phase === "world"
              ? "Now shape the setting, mood, and magic around your character."
              : "You make every creative decision. Nova turns each choice into a 3D character."}
          </p>
        </div>
        {phase === "world" ? (
          <Badge tone="purple">World-building stage</Badge>
        ) : !complete ? (
          <Badge tone="cyan">Creative choice {step + 1} of {STEP_TITLES.length}</Badge>
        ) : (
          <Badge tone="success">Character created</Badge>
        )}
      </header>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(30rem,1.1fr)]">
        <Card tone="purple" className="min-w-0">
          {phase === "world" ? (
            <WorldDesignPanel
              draft={draft}
              patch={patch}
              complete={worldComplete}
              onBuild={() => setWorldComplete(true)}
              onEdit={() => setWorldComplete(false)}
              onBack={() => {
                setPhase("character");
                setComplete(true);
                setShowBuild(false);
              }}
            />
          ) : (
            <>
              {!complete ? (
                <ProgressBar
                  value={step + 1}
                  max={STEP_TITLES.length}
                  tone="purple"
                  label={`Choice ${step + 1} of ${STEP_TITLES.length}`}
                />
              ) : null}

              <div className="mt-6 min-h-[21rem]">
                {renderStep(step, draft, patch, originalityNudge)}
              </div>

              {error ? (
                <p role="alert" className="mt-4 rounded-field bg-danger/12 p-3 font-semibold text-danger">
                  {error}
                </p>
              ) : null}

              {!complete ? (
                <div className="mt-6 flex items-center justify-between gap-3">
                  {step > 0 ? (
                    <Button variant="secondary" onClick={() => setStep((current) => current - 1)} leadingIcon="←">
                      Back
                    </Button>
                  ) : (
                    <span />
                  )}
                  <Button onClick={next} trailingIcon={step === STEP_TITLES.length - 1 ? "✨" : "→"}>
                    {step === 0 && learningConcept
                      ? "Open visual lesson"
                      : step === STEP_TITLES.length - 1
                        ? "Build my character"
                        : "Next choice"}
                  </Button>
                </div>
              ) : (
                <FinishedPanel
                  draft={draft}
                  showBuild={showBuild}
                  onShowBuild={() => setShowBuild(true)}
                  onContinue={() => {
                    setShowBuild(false);
                    setWorldComplete(false);
                    setPhase("world");
                  }}
                  onEdit={() => {
                    setShowBuild(false);
                    setComplete(false);
                    setStep(STEP_TITLES.length - 1);
                  }}
                />
              )}
            </>
          )}
        </Card>

        <div className="lg:sticky lg:top-6">
          <CharacterPreview3D
            idea={draft.idea}
            heroName={draft.heroName || "Your hero"}
            trait={draft.heroTrait}
            bodyShape={draft.bodyShape}
            color={draft.color}
            accessory={draft.accessory}
            companionName={draft.companionName || "Companion"}
            companionType={draft.companionType}
            worldSetting={draft.worldSetting}
            worldMood={draft.worldMood}
            worldFeature={draft.worldFeature}
          />
          <div className="mt-3 flex flex-wrap justify-center gap-2 text-sm">
            <Badge tone="purple">{draft.heroName || "Your hero"} · {draft.heroTrait} {draft.heroRole}</Badge>
            <Badge tone="cyan">
              {darkFairy ? "Horned dark fairy · staff · raven" : `${draft.companionName || "Companion"} · ${draft.companionType}`}
            </Badge>
          </div>
        </div>
      </div>
    </PageContainer>
  );
}

function renderStep(
  step: number,
  draft: WorldBuildDraft,
  patch: (values: Partial<WorldBuildDraft>) => void,
  originalityNudge: boolean,
) {
  if (step === 0) {
    const learningConcept = detectLearningConcept(draft.idea);
    const learningRequest = looksLikeLearningRequest(draft.idea);
    return (
      <div className="space-y-4">
        <p className="text-lg text-ink">
          Tell Nova what you want to create—or a maths or science concept you want to understand.
        </p>
        <label className="block">
          <span className="sr-only">Universe idea</span>
          <textarea
            autoFocus
            value={draft.idea}
            onChange={(event) => {
              const idea = event.target.value;
              const ideaPreset = getWorldIdeaPreset(idea);
              patch({
                idea,
                ...(ideaPreset !== draft.ideaPreset
                  ? getWorldIdeaPresetPatch(idea)
                  : {}),
              });
            }}
            rows={4}
            placeholder="For example: a magical storybook universe in the clouds"
            className="w-full rounded-field bg-space-900/75 p-4 text-lg text-ink ring-1 ring-border placeholder:text-ink-faint focus-visible:ring-2 focus-visible:ring-focus"
          />
        </label>
        {originalityNudge ? (
          <div className="rounded-field bg-warning/12 p-4 text-sm text-ink ring-1 ring-warning/30">
            Great inspiration. Let&apos;s make a fresh universe with your own characters, names, outfits, and story rules.
          </div>
        ) : null}
        {learningConcept ? (
          <Card tone="cyan">
            <div className="flex items-start gap-3">
              <span aria-hidden="true" className="text-4xl">{learningConcept.icon}</span>
              <div>
                <Badge tone={learningConcept.subject === "Maths" ? "purple" : "cyan"}>
                  {learningConcept.subject} concept detected
                </Badge>
                <h2 className="mt-3 text-h3 text-ink">Visual lesson ready: {learningConcept.title}</h2>
                <p className="mt-1 text-ink-muted">
                  You will predict, change an animated model, reveal the explanation in three parts, and answer one application question.
                </p>
              </div>
            </div>
          </Card>
        ) : learningRequest ? (
          <Card tone="purple">
            <h2 className="text-h3 text-ink">Which concept should Nova show?</h2>
            <p className="mt-1 text-sm text-ink-muted">Choose one visual lesson to start. More concepts can be added to this library.</p>
            <div className="mt-4 flex flex-wrap gap-2" aria-label="Available visual concepts">
              {LEARNING_CONCEPT_LIST.map((concept) => (
                <Button
                  key={concept.id}
                  size="sm"
                  variant="secondary"
                  onClick={() => patch({ idea: `I want to understand ${concept.title}` })}
                >
                  {concept.icon} {concept.title}
                </Button>
              ))}
            </div>
          </Card>
        ) : null}
      </div>
    );
  }
  if (step === 1) {
    return (
      <div className="space-y-5">
        <label className="block">
          <span className="mb-2 block font-display font-semibold text-ink">What is the hero called?</span>
          <input value={draft.heroName} onChange={(event) => patch({ heroName: event.target.value })} maxLength={24} className="min-h-touch w-full rounded-field bg-space-900/75 px-4 text-lg text-ink ring-1 ring-border focus-visible:ring-2 focus-visible:ring-focus" />
        </label>
        <ChoiceGrid label="What does your hero love doing?" options={ROLE_OPTIONS} value={draft.heroRole} onChange={(value) => patch({ heroRole: value as HeroRole })} />
        <ChoiceGrid label="What is their strongest quality?" options={TRAIT_OPTIONS} value={draft.heroTrait} onChange={(value) => patch({ heroTrait: value as HeroTrait })} />
      </div>
    );
  }
  if (step === 2) {
    return (
      <div className="space-y-5">
        <ChoiceGrid label="Choose a silhouette" options={SHAPE_OPTIONS} value={draft.bodyShape} onChange={(value) => patch({ bodyShape: value as BodyShape })} />
        <fieldset>
          <legend className="mb-2 font-display font-semibold text-ink">Choose a main color</legend>
          <div className="flex flex-wrap gap-3">
            {COLORS.map((color) => (
              <button key={color} type="button" aria-label={`Use color ${color}`} aria-pressed={draft.color === color} onClick={() => patch({ color })} className="h-12 w-12 rounded-pill border-4 border-space-900 shadow-card ring-2 ring-transparent transition hover:scale-110 aria-pressed:ring-focus" style={{ backgroundColor: color }} />
            ))}
          </div>
        </fieldset>
        <ChoiceGrid label="Choose one special item" options={ACCESSORY_OPTIONS} value={draft.accessory} onChange={(value) => patch({ accessory: value as Accessory })} />
      </div>
    );
  }
  if (step === 3) {
    return (
      <div className="space-y-5">
        <label className="block">
          <span className="mb-2 block font-display font-semibold text-ink">Name the companion</span>
          <input value={draft.companionName} onChange={(event) => patch({ companionName: event.target.value })} maxLength={24} className="min-h-touch w-full rounded-field bg-space-900/75 px-4 text-lg text-ink ring-1 ring-border focus-visible:ring-2 focus-visible:ring-focus" />
        </label>
        <ChoiceGrid label="Who are they?" options={COMPANION_OPTIONS} value={draft.companionType} onChange={(value) => patch({ companionType: value as CompanionType })} />
      </div>
    );
  }
  return (
    <div className="space-y-5">
      <p className="text-lg text-ink">Every good world needs a problem its characters care about.</p>
      <ChoiceGrid label="Choose the first challenge" options={CHALLENGE_OPTIONS} value={draft.challenge} onChange={(value) => patch({ challenge: value as WorldChallenge })} />
    </div>
  );
}

function ChoiceGrid({ label, options, value, onChange }: { label: string; options: { value: string; label: string; icon?: string }[]; value: string; onChange: (value: string) => void }) {
  return (
    <fieldset>
      <legend className="mb-2 font-display font-semibold text-ink">{label}</legend>
      <div className="grid gap-2 sm:grid-cols-2">
        {options.map((option) => (
          <button key={option.value} type="button" aria-pressed={value === option.value} onClick={() => onChange(option.value)} className="min-h-touch rounded-field bg-space-900/65 px-4 py-3 text-left font-semibold text-ink ring-1 ring-border transition hover:bg-surface-hover aria-pressed:bg-primary aria-pressed:text-on-primary aria-pressed:ring-primary">
            {option.icon ? <span aria-hidden="true" className="mr-2">{option.icon}</span> : null}{option.label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

function FinishedPanel({
  draft,
  showBuild,
  onShowBuild,
  onContinue,
  onEdit,
}: {
  draft: WorldBuildDraft;
  showBuild: boolean;
  onShowBuild: () => void;
  onContinue: () => void;
  onEdit: () => void;
}) {
  const challenge = CHALLENGE_OPTIONS.find((option) => option.value === draft.challenge)?.label;
  return (
    <div className="mt-6 space-y-5">
      <p className="text-lg text-ink-muted">
        In <strong className="text-ink">{draft.idea}</strong>, {draft.heroName} the {draft.heroTrait} {draft.heroRole} and {draft.companionName} must {challenge?.toLowerCase()}.
      </p>
      {!showBuild ? (
        <Card tone="cyan" className="text-center">
          <p className="font-display text-h3 text-ink">Want to see how your 3D character was built?</p>
          <div className="mt-4 flex flex-wrap justify-center gap-3">
            <Button onClick={onShowBuild}>Yes, show me</Button>
            <Button onClick={onContinue} variant="secondary" trailingIcon="→">
              Continue to world
            </Button>
          </div>
        </Card>
      ) : (
        <>
          <ol className="space-y-3" aria-label="How the character was built">
            {[
              `Idea: You chose the universe — “${draft.idea}.”`,
              `Character: You made ${draft.heroName} a ${draft.heroTrait} ${draft.heroRole}.`,
              `3D model: Nova assembled a ${draft.bodyShape} body, ${draft.color} material, face, arms, legs, and a ${draft.accessory}.`,
              `Cast: You added ${draft.companionName}, a ${draft.companionType} companion.`,
              `Story logic: You chose the challenge “${challenge}.”`,
            ].map((item, index) => (
              <li key={item} className="flex gap-3 rounded-field bg-space-900/55 p-3 text-ink-muted ring-1 ring-border/70">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-pill bg-primary font-bold text-on-primary">{index + 1}</span>
                <span>{item}</span>
              </li>
            ))}
          </ol>
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-border/70 pt-5">
            <Button variant="secondary" onClick={onEdit} leadingIcon="←">
              Back to choices
            </Button>
            <Button onClick={onContinue} trailingIcon="→">
              Continue to world
            </Button>
          </div>
        </>
      )}
    </div>
  );
}

function WorldDesignPanel({
  draft,
  patch,
  complete,
  onBuild,
  onEdit,
  onBack,
}: {
  draft: WorldBuildDraft;
  patch: (values: Partial<WorldBuildDraft>) => void;
  complete: boolean;
  onBuild: () => void;
  onEdit: () => void;
  onBack: () => void;
}) {
  const setting = SETTING_OPTIONS.find((option) => option.value === draft.worldSetting)?.label;
  const mood = MOOD_OPTIONS.find((option) => option.value === draft.worldMood)?.label;
  const feature = FEATURE_OPTIONS.find((option) => option.value === draft.worldFeature)?.label;

  if (complete) {
    return (
      <div className="space-y-6">
        <Badge tone="success">Scene built</Badge>
        <div>
          <h2 className="text-h2 text-ink">Your first scene is ready</h2>
          <p className="mt-3 text-lg text-ink-muted">
            {draft.heroName} enters a {mood?.toLowerCase()} {setting?.toLowerCase()} where {feature?.toLowerCase()} changes the adventure.
          </p>
        </div>
        <ol className="space-y-3" aria-label="World-building decisions">
          {[`Setting: ${setting}`, `Mood: ${mood}`, `Special feature: ${feature}`].map((item, index) => (
            <li key={item} className="flex gap-3 rounded-field bg-space-900/55 p-3 text-ink-muted ring-1 ring-border/70">
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-pill bg-primary font-bold text-on-primary">{index + 1}</span>
              <span>{item}</span>
            </li>
          ))}
        </ol>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/70 pt-5">
          <Button variant="secondary" onClick={onEdit} leadingIcon="←">
            Edit world
          </Button>
          <ButtonLink href="/home" trailingIcon="✓">
            Save world and finish
          </ButtonLink>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <p className="text-lg text-ink-muted">
        Continue building: choose what surrounds the character. The 3D scene updates with every choice.
      </p>
      <ChoiceGrid
        label="Where does the scene begin?"
        options={SETTING_OPTIONS}
        value={draft.worldSetting}
        onChange={(value) => patch({ worldSetting: value as WorldSetting })}
      />
      <ChoiceGrid
        label="How should the scene feel?"
        options={MOOD_OPTIONS}
        value={draft.worldMood}
        onChange={(value) => patch({ worldMood: value as WorldMood })}
      />
      <ChoiceGrid
        label="Add one unforgettable feature"
        options={FEATURE_OPTIONS}
        value={draft.worldFeature}
        onChange={(value) => patch({ worldFeature: value as WorldFeature })}
      />
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/70 pt-5">
        <Button variant="secondary" onClick={onBack} leadingIcon="←">
          Back to character
        </Button>
        <Button onClick={onBuild} trailingIcon="✨">
          Build this world
        </Button>
      </div>
    </div>
  );
}
