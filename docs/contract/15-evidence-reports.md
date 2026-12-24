# 15 Evidence, publication and reliability

Grep this file, do not read it whole. Notation: `00-common.md`. List ops (`→ *`) also take `cursor limit updated_after`.

## Portal operations

- `GET /attachments` · Employee,Customer · in `asset:@asset?` · → `*Record_attachment` · Authorized association and visibility
- `POST /attachments` · Employee,Customer · in `asset:@asset target_type:t target:u purpose:t visibility:private/related/customer/operations` · → `Receipt` · Authorized association and visibility
- `GET /attachments/{id}` · Employee,Customer · → `Record_attachment`
- `GET /audit-events` · SA · in `actor:@principal?` · → `*Record_audit_event` · Critical redacted history
- `GET /audit-events/{id}` · SA · → `Record_audit_event`
- `GET /devices` · self · → `*push_device.id,platform,created_at` · Own devices. No raw token
- `POST /devices/register` · Customer,Employee · in `platform:ios/android push_token:t` · → `Receipt` · Associate revocable delivery destination with current session
- `POST /devices/{id}/unregister` · self · → `Receipt` · Revoke caller device association and suppress future sends
- `POST /exports` · Executive,Manager,Finance · in `report:t filters:j format:pdf/xlsx` · → `Receipt` · Validate allowed fields and recheck scope before download
- `GET /exports/{id}/status` · Executive,Manager,Finance · → `export_job.id,state,asset,expires` · Requester only subject to current grants
- `POST /files/start` · Customer,Employee,Guest · in `media_type:t bytes:l checksum:t previous:u? purpose:t target:u?` · → `asset_id:u upload_url:t expires_at:d` · Restrict guest upload to own intake or required initial deposit proof. Generate private upload grant
- `GET /files/{id}/access` · Customer,Employee · → `url:t expires_at:d` · Check current attachment scope and clean status
- `POST /files/{id}/complete` · Customer,Employee,Guest · in `checksum:t` · → `Receipt` · Verify bytes and quarantine until scan succeeds
- `GET /files/{id}/status` · Employee,Guest,Customer · → `asset.id,state` · Owner or authorized uploader only
- `POST /jobs/{id}/milestones` · Ops · in `code:t message_ar:t message_en:t eta:d? evidence:ids?` · → `Receipt` · Assigned Operations approves and publishes. Emit deduplicated notification atomically
- `GET /records/{id}/version` · Employee,Customer,Guest,Rep,Device · in `target_type:t` · → `version:i` · Scoped version lookup for If-Match. Only on existing read or command grant
- `GET /reports/{report}` · Executive,Manager,Finance · in `starts:d ends:d department:u?` · → `*metric` · Allow-listed report keys and permission-filtered drill-down
- `POST /sync/field` · Employee · in `events:syncs` · → `results:sync_results` · Replay assigned evidence references only with per-item conflicts. No offline approvals

## Mobile only (never call from the portal)

`GET /jobs/{id}/timeline`, `GET /me/notifications`, `POST /notifications/{id}/read`

## Records

Every record also has `id version created_at updated_at`.

- **asset** owner:@principal? object_key:t media_type:t bytes:l checksum:t captured:d? previous:@asset? state:[pending|quarantined|clean|rejected|archived]
- **attachment** asset:@asset target_type:t target:u purpose:t visibility:[private|related|customer|operations]
- **milestone** job:@job code:t message_ar:t message_en:t eta:d? publisher:@staff published:d
- **notification** customer:@customer? request:@request? milestone:@milestone? channel:[in_app|push|sms|whatsapp] dedupe:t template_code:t state:[pending|sent|failed|read] sent:d? read_at:d?
- **audit_event** actor:@principal? action:t target_type:t target:u before_data:j? after_data:j? reason:t? correlation:u occurred:d
- **outbox** topic:t aggregate:u revision:i payload:j dedupe:t attempts:i available:d delivered:d? error:t?
- **dedup** scope:t key:t request_hash:t result:j? expires:d
- **export_job** staff:@staff report:t filters:j format:[pdf|xlsx] asset:@asset? expires:d? state:[queued|running|ready|failed|expired]
- **push_device** actor:@principal session:@session_record platform:[ios|android] token_cipher:t revoked_at:d?
- **sync_item** staff:@staff device:t client_id:u target:u version_seen:i captured:d outcome:[applied|conflict|rejected]
