# Decisions needed from the product owner

Each item is something the plan or the contract leaves open that only the owner can settle. The portal works from the stated default until an answer arrives.

## D1 QR code for the authenticator key (task 2.3)

- **Card says:** the enrolment key is shown as a QR code and as text.
- **Blocker:** `AGENTS.md` forbids a new dependency unless the card names it, and the card names none. A QR code needs either a library (for example `qrcode`) or a QR encoder written by us.
- **What was built:** the key as text with a copy button, and, when the key is an `otpauth://` address, an "Open in authenticator app" link that works on a phone. No QR yet.
- **Decide:** approve adding one small QR library (recommended, then the QR is a one-file change in `activate-form.tsx`), or accept text and link only.

**Answer:**
