# Nova Visual Learning Lab — research rationale

## Product decision

The first local version supports six bounded, reviewed concepts: fractions,
linear equations, the Pythagorean theorem, photosynthesis, gravity, and electric
circuits. It does not generate unverified explanations for arbitrary concepts.

Each lesson uses the same four-part learning loop:

1. Predict before the explanation.
2. Change one variable in a learner-controlled visual model.
3. Reveal the causal explanation in three signalled segments.
4. Retrieve and apply the idea with feedback.

## Evidence used

- Richland, Kornell, and Kao found a pretesting benefit even when initial
  retrieval attempts were unsuccessful. This supports asking for a prediction
  before revealing the model. DOI: 10.1037/a0015729.
  https://pubmed.ncbi.nlm.nih.gov/19751074/
- Mayer and Chandler found transfer benefits when learners controlled the pace
  of a narrated animation. This supports play/pause and learner-controlled
  explanation segments. DOI: 10.1037/0022-0663.93.2.390.
  https://doi.org/10.1037/0022-0663.93.2.390
- Mautone and Mayer found that signalling the structure of a scientific
  explanation improved transfer. This supports numbered explanation stages and
  highlighting the changing variable. DOI: 10.1037/0022-0663.93.2.377.
  https://doi.org/10.1037/0022-0663.93.2.377
- Adams and colleagues' PhET interface studies emphasize interactive,
  game-like models that connect visible phenomena to underlying scientific
  relationships, with minimal irrelevant information.
  https://phet.colorado.edu/publications/PhET_Interviews_I.pdf
- Karpicke and Blunt found that retrieval practice promoted conceptual science
  learning and transfer. This supports the final no-score application prompt.
  DOI: 10.1126/science.1199327.
  https://pubmed.ncbi.nlm.nih.gov/21252317/
- McDaniel and colleagues tested low-stakes retrieval in eighth-grade science
  classrooms. This supports keeping the application check short, low-pressure,
  and feedback-rich. DOI: 10.1037/a0021782.
  https://eric.ed.gov/?id=EJ934340

## Boundaries

- The visuals are explanatory models, not scale-accurate scientific diagrams.
- Content is deterministic and reviewed locally; there is no live AI-generated
  curriculum in this version.
- New concepts require a subject-matter review, a misconception check, and a
  tested visual model before being added to the registry.
- The activity records no grade, intelligence label, or comparison with other
  learners.
