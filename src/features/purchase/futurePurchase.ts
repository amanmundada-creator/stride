/*
 * ─────────────────────────────────────────────────────────────────────────────
 *  PLACEHOLDER: future one-time purchase. NOT IMPLEMENTED.
 * ─────────────────────────────────────────────────────────────────────────────
 *
 *  Stride has no payments, no pricing page and no checkout. Every feature is
 *  free. This file only marks where a future one-time purchase (for example a
 *  supporter unlock) would plug in, so nobody adds one ad hoc elsewhere.
 *
 *  Before building one:
 *   - Most users are 17. India's DPDP Act 2023 requires verifiable parental
 *     consent to process a minor's data, and a purchase flow needs a policy for
 *     buyers under 18.
 *   - Use a licensed payment gateway server-side. Never take card or UPI
 *     details in this client, and never store them in IndexedDB.
 *   - Keep it a one-time purchase. No subscriptions, no AutoPay mandates, and
 *     no feature that a student needs for safety or privacy behind a paywall.
 *
 *  Intentionally exports nothing that the UI uses.
 */
export {}
