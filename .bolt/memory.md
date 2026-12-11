# Project memory

## Product intent & audience

- Full hospitality app for a hotel: public visitor site, reservation/check-in flows, payments, admin area, and transactional email templates.
- Brand: **De Crab Hotel & Suites** (formerly "Enitona Hotel"), located at No 2 Dan Amadi Street, Stream View, Atali Town, Ohio Akpor LGA, Rivers State, Nigeria.
- Contact: `decrab.empire@gmail.com`, `07078000030`.
- Domain: `xawft.space`; system sender email: `xawft@xawft.space` (Brevo).

## Brand personality & voice

- Guest-facing copy is hospitality-oriented; brand name and contact details appear consistently across site, admin, payment messages, and email templates.
- Email templates use a standardized footer with contact email.

## Visual design & UX direction

- Brand logo is an uploaded asset; applied across all pages (header, admin shell) and email templates.
- Email templates live as code files in the codebase (not external service templates), directly editable.
- Old "enitona" photo filenames were intentionally left unchanged — asset names, not visible branding.

## Decisions, constraints & rationale

- Full rebrand completed: all visible "Enitona Hotel" references replaced with De Crab Hotel & Suites across site, admin, metadata, message subjects, reservation tokens, and all email template footers/contacts.
- Contact details centralized in content updates: new address, phone `07078000030`, email `decrab.empire@gmail.com` everywhere (including `complaint-response`-style multi-reference templates).
- Production build required reduced build concurrency (single-CPU project-level build setting) due to environment `EAGAIN` file-access limits — keep this setting for future builds.
- Type checker reports pre-existing database typing issues in unrelated service code; not caused by rebrand, left untouched to avoid disrupting reservation check-ins.

## Open questions & assumptions

- Is `decrab.empire@gmail.com` the intended public contact email, or should it be centralized (env/config) so footers reference one source instead of hardcoded strings?
- `xawft@xawft.space` remains the Brevo system sender; confirm whether public-facing footers should differ from the sender address.
- Old contact references in already-sent emails are immutable post-send.