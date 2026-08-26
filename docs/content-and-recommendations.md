# Nova — Content & Recommendations (Chunk 4)

The personalized home and mission-discovery layer. One application, one learning
engine. Age changes **presentation** only; interests, preferences, experience,
evidence, and learner choices change **content recommendations**. No
intelligence score, no learner comparisons, no live AI.

## Mission catalog

`src/lib/content/missions.ts` — content only, kept out of React. Each
`MissionContent` has: id, learning objective, primary + secondary domains,
supported formats, interest tags, estimated minutes, **mission policy** (all
creativity safeguards on via `defaultMissionPolicy()`), availability, route,
three presentation variants, a local visual theme, and recommendation metadata.

Six missions:

| Mission | Primary domain | Secondary | Formats | Availability |
| --- | --- | --- | --- | --- |
| Frostclaw Creature Lab | creative-building | output-evaluation | images/stories/games | **Available & playable** (Chunk 5) |
| Moonlight Market Prompt Quest | prompt-design | project-communication | images/stories | **Available & playable** (Chunk 6) |
| AI Myth Detective | output-evaluation | responsible-ai | data/social-impact/websites | Coming soon |
| Build a Helpful Chatbot | ai-awareness | prompt-design | chatbots/websites | Coming soon |
| Eco Data Lab | data-literacy | responsible-ai | data/social-impact | Coming soon |
| Game Character Brain | logic-debugging | creative-building | games | Coming soon |

Every mission enforces: learner idea before AI output, commitment, comparison,
judgment, testing, reflection, and clear separation of learner vs AI
contributions.

### Playable vs. placeholder missions

`isPlayable(mission)` is `availability === "available" && functional`. As of
Chunk 6, **Frostclaw Creature Lab** (Chunk 5) and **Moonlight Market Prompt
Quest** (Chunk 6) are playable — their cards show **Start / Continue / Try
again** (driven by the learner's session state). The remaining catalog missions
are coming-soon (disabled **"Coming soon"**, never playable). Any available but
not-yet-functional mission would show **"Preview mission"**; none exist now.

## Presentation variants

Each mission has three variants (Discovery / Studio / Maker Lab), each with a
display title, short description, challenge brief, learning promise, CTA label,
visual treatment, and estimated-time label. **All three share the same learning
objective and mission policy** — simpler presentation, never weaker ideas.

- **Discovery (12–13):** short instructions, concrete examples, larger visuals,
  more Nova guidance, guided entry; playful but not babyish.
- **Studio (14–15):** creative-challenge framing, medium length, more choice,
  multi-step, moderate Nova presence.
- **Maker Lab (16–18):** concise brief, mature/technical presentation,
  real-world context, portfolio-oriented, minimal mascot.

Age selects the variant via the personalization decision — it is never an
ability score and never hides missions.

## Visual adaptation

`src/components/missions/MissionArt.tsx` — local SVG + CSS gradients only, no
remote images, no animation (so reduced-motion is inherently safe):

- **Discovery:** large focal icon, bright spotlight glow, few labels.
- **Studio:** layered cinematic shapes, project-type labels, moderate density.
- **Maker Lab:** technical grid / schematic, `motif.schema` label, format +
  entry-path labels, mature density, low mascot presence.

The Nova brand, navigation, accessibility, contrast, and reduced-motion support
are preserved across all three.

## Recommendation inputs

`recommendMissions()` (`src/lib/content/recommend.ts`) is pure and
deterministic. Inputs: active learner, personalization decision, preferred
formats, interests, AI + coding experience, domain progress, completed
activities, artifacts, and optional learner-selected filters (formats,
interests, domains).

Output per recommendation: mission, selected variant, band, title, reading-
adjusted description, learning objective, **reason**, estimated time, support
level, entry path, availability, playable flag, "try something new" flag, and a
`relevance` number (fit ranking — **not** an ability rating). The result also
carries `primary`, `trySomethingNew`, and a `filtered` flag.

## Ranking rules

- Prefer the learner's selected project formats (`+5` each).
- Prefer missions matching learner interests (`+3` each).
- Experience selects the **entry path** (guided/standard/open) — never a score.
- Lower the rank of recently completed missions (`-6`).
- Coming-soon missions rank slightly lower (`-1`) but are still shown.
- Deterministic tie-break by catalog order; identical input → identical output.
- Learner-selected filters restrict the set and override automatic ranking.

## Explanation rules

Every recommendation states why it appeared, in plain language, e.g.:

- "This matches your interest in stories."
- "Recommended because you enjoy games and art."
- "Recommended because you like data projects projects." *(format fallback)*
- "Try something new: explore data literacy."
- "You've explored this one — here's a fresh angle to try." *(completed)*

Never used: intelligence scores, hidden psychological labels, comparisons with
other learners, engagement scoring, or randomness.

## Diversity safeguard (anti-bubble)

Documented rules, implemented in `recommend.ts`:

1. Include at least one preferred-format recommendation.
2. Include at least one **different-format** recommendation (the "Try something
   new" pick is chosen from missions whose formats the learner hasn't preferred).
3. Avoid three consecutive recommendations from one learning domain
   (`avoidThreeConsecutiveDomains`).
4. Lower the rank of a recently completed mission.
5. Let the learner explore the full catalog at `/missions`.
6. Never hide content because of age — age only selects the presentation
   variant.

## Daily-goal limitation

The learner's saved daily goal (minutes) is shown, but there is **no timer**, so
minutes are clearly labelled an **estimate**. For the MVP, one completed
activity is the first progress unit ("First activity of the day"). The home
shows completed-activity counts and the chosen goal, with encouraging, neutral
language — no guilt, no punishment for missed days.

## Thinking Powers

The five powers show **observable evidence counts** ("Practised N times"),
never scores, percentiles, rankings, comparisons, or a "weakest skill". When a
power has no evidence, neutral guidance explains how to practise it
(`THINKING_POWER_PRACTICE`).

## Manual test results

Verified headless (Chrome) at 320 / 768 / 1440 px with three seeded profiles:

- **Aria (12, Discovery):** Discovery mode, large playful hero, visible 🦊 Nova
  guidance, game-oriented recommendation (Frostclaw), no babyish language.
- **Bea (15, Studio, reduced reading):** Studio mode, story-oriented
  recommendation (Prompt Quest), shortened descriptions, objective unchanged.
- **Cai (17, Maker Lab, data/challenge):** Maker Lab mode, technical schematic
  art, data/audit recommendation, minimal mascot, no child-oriented wording.
- Changing Cai's preferred format to Games surfaced a game mission immediately.
- Switching to Aria removed all of Cai's content (no stale data).
- `/missions`: all six shown; Games filter narrowed results; Clear restored the
  full catalog; coming-soon missions render as disabled "Coming soon".
- No horizontal overflow, no console errors, no hydration warnings.
