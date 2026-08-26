# Nova crew — 3D character asset provenance

These GLB characters are pre-made, permissively-licensed assets cast into the
Nova / Mira / Arlo roles. They are NOT original Blender authorship — that path
was evaluated and rejected (scripted geometry could not credibly clear the
visual-quality bar), and pro-made rigged/animated GLBs were chosen instead.

Final assets live in `public/models/nova-crew/`. They were processed with
[glTF-Transform](https://gltf-transform.dev/) (`dedup`, `prune`, `weld`;
textures capped at 1024px). Draco/meshopt compression was deliberately NOT
applied: first-load is only Nova (~435 KB), and a Draco/meshopt decoder would
introduce an asset/network dependency that conflicts with the app's
no-external-request guarantee.

| Role | File | Source model | Origin | License | Clips |
|------|------|--------------|--------|---------|-------|
| Nova | `nova.glb` | RobotExpressive | three.js examples (`mrdoob/three.js`) | **CC0 1.0** — Tomás Laulhé ([Quaternius](https://quaternius.com/)), facial morphs by Don McCurdy | Idle, Wave, Jump, ThumbsUp, Yes, No, Dance, Punch, Walking, Running, Sitting, Standing, WalkJump, Death (+ facial morphs) |
| Mira | `mira.glb` | Xbot | three.js examples (`mrdoob/three.js`) | Adobe/Mixamo demo rig — free use; **not CC0** | idle, agree, headShake, run, walk, sad_pose, sneak_pose |
| Arlo candidate (not shown) | `arlo.glb` | Soldier | three.js examples (`mrdoob/three.js`) | Adobe/Mixamo demo rig — free use; **not CC0** | Idle, Run, Walk (TPose excluded) |

## License notes
- **Nova** is fully CC0 and unrestricted.
- **Mira / the preview Arlo treatment** currently share the Xbot Adobe/Mixamo
  demo rig redistributed by the three.js project. The tactical Soldier file is
  retained only as an unused source candidate and is not shown to learners.
  Before commercial release, replace both Xbot roles with original or CC0
  character rigs (for example, Quaternius CC0 characters).

## Behavior mapping
The app defines a fixed behavior vocabulary (Idle, Wave, Point, Think,
Celebrate, LookToward, Enter, Exit). Each character maps a behavior to an
authored clip when a good match exists, and otherwise to a synthesized
transform animation (smooth root/head rotation for look/point, a spring hop for
celebrate, fade+scale for enter/exit). Nova is clip-rich; Mira and Arlo lean
more on synthesized reactions because their clip sets are smaller.
