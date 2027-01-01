# School Axis — Pre-Production Security Test Checklist

## Auth
- [ ] No login: RTDB direct GET/PUT returns permission denied.
- [ ] Gmail user with no school claim cannot call school modules.
- [ ] Disabled user and revoked token cannot call school modules.
- [ ] Unverified parent Gmail cannot discover family profiles.
- [ ] Verified parent Gmail sees only linked children.

## Tenant isolation
- [ ] School A Principal cannot request School B ID in any non-Super-Admin callable.
- [ ] School A teacher cannot read or update School B records.
- [ ] Teacher cannot access a class not in current class assignment.
- [ ] Student/Parent cannot see class-targeted rows for another class.
- [ ] Student/Parent responses do not include guardian email, height/weight history or private photo paths.
- [ ] Super Admin-only callables reject Principal/Teacher/Parent tokens.

## Validation / duplication
- [ ] Empty required fields rejected server-side.
- [ ] Negative and non-finite fee/maintenance/stock/marks values rejected.
- [ ] Duplicate GR, invoice, receipt, ISBN/barcode, attendance day and installment are rejected or idempotently updated.
- [ ] Concurrent Store orders cannot reserve stock below zero.
- [ ] Store closed/offline rejects orders and pickup.

## Storage
- [ ] Wrong schoolId path denied.
- [ ] Unauthorized role cannot read HR or student photo paths.
- [ ] Unsupported MIME type (especially SVG/HTML) and oversized upload rejected.
- [ ] Teaching files contain only shared educational materials until class-scoped Storage links are implemented.

## Operations
- [ ] Deploy rules/functions/hosting to a staging Firebase project.
- [ ] Test slow network, offline, expired session and missing/empty collections.
- [ ] Review API key HTTP referrer/API restrictions.
- [ ] Configure Firebase App Check and test before enforcement.
- [ ] Test backup and restore, and configure billing budget alerts.
