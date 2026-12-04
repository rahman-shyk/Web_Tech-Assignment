# Open Questions

## Q-001: Durable job queue

Choose Redis/BullMQ, MongoDB-backed queues, or a hosted provider before asynchronous production workloads begin.

## Q-002: Initial subscription plans and prices

The MVP has a configurable Starter feature set and plan catalog, but prices,
billing intervals, and payment collection were not provided in the SRS.

## Q-003: Payment and shipping providers

Use mock adapters until a real provider is selected.

## Q-004: Netlify Preview setup

Netlify authentication and GitHub connection are complete, and the app source
is on the `netlify-preview` branch. Create the preview site with an isolated
staging MongoDB URI; no deploy has been published.

## Q-005: Staff onboarding and password recovery

There is no email provider configured. Super Admin creates an initial owner
password, and owners create staff with a temporary password to share securely
out-of-band. Add expiring invitation/reset flows after selecting an email
provider.
