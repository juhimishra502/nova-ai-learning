# Legal & compliance review required (BLOCKER for any public child-data pilot)

**Nova is a technical prototype. It is NOT legally compliant and makes no
compliance claim.** The account/consent groundwork in this build creates
*technical* consent records only. It does **not** establish compliance with
COPPA, GDPR, UK GDPR, India's DPDP Act, or any education or child-safety law.

A qualified lawyer (and, where relevant, a data-protection officer and a
child-safety specialist) **must** review and sign off before any pilot that
collects real children's data leaves a fully local, non-networked setup.

This document lists the review items that are **out of engineering scope** and
remain open. Nothing here is approved.

## Required legal/operational reviews (all OPEN)

- [ ] **Parental-consent verification** — the "I am the parent or legal guardian"
      checkbox is an *assertion*, not verified parental consent. A compliant
      mechanism for verifiable parental consent is required and not built.
- [ ] **Age assurance** — Nova records a self-declared current age. There is no
      age-verification or age-assurance mechanism.
- [ ] **Privacy-policy review** — a real, versioned privacy policy authored and
      legally reviewed for each target jurisdiction.
- [ ] **Terms review** — legally reviewed terms of service.
- [ ] **Data residency** — where data is stored and processed (Supabase region
      selection, sub-processors) reviewed against each jurisdiction.
- [ ] **Data-processing agreements** — DPAs with Supabase and any email/auth
      sub-processor.
- [ ] **Retention periods** — defined, justified, and enforced retention/erasure
      schedules (see docs/data-retention.md — deferred).
- [ ] **Backup deletion** — deletion that also removes data from backups/replicas
      within a defined window.
- [ ] **Incident response** — a breach-notification and incident-response plan.
- [ ] **User-rights handling** — access, rectification, erasure, portability, and
      objection request handling, with identity verification.
- [ ] **Child-safety review** — safeguarding review appropriate to a 12–18
      audience.
- [ ] **Email-provider review** — the auth email provider's terms, deliverability,
      and data handling.
- [ ] **Cross-border data transfer** — lawful transfer mechanisms (e.g. SCCs)
      where data crosses borders.
- [ ] **Accessibility review** — an independent WCAG audit for the account and
      consent flows.

## Engineering limitations that also block a public pilot

- Cloud account mode (Supabase) is **not implemented** in this build. This
  session added only local, environment-independent groundwork (data-mode config
  + a persistence-adapter boundary). See docs/chunk-11-groundwork.md.
- The local Parent Mode PIN is a **local convenience gate**, not authentication.
- No verified email/identity, no rate limiting, no abuse protection, no audit
  logging are built.
- Shared-device separation (multiple children on one device) needs a dedicated
  security review; it is not solved.

## Status

**Not approved. Do not run a public child-data pilot on this build.** A local,
non-networked demo with fictional or supervised-and-consented data is the only
sanctioned use until every item above is closed by qualified reviewers.
