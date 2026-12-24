# 01 Access and identity

Grep this file, do not read it whole. Notation: `00-common.md`. List ops (`→ *`) also take `cursor limit updated_after`.

## Portal operations

- `POST /auth/activate` · public · in `invitation:t password:t` · → `enrollment:t` · Single-use activation and optional MFA enrollment where required
- `POST /auth/activation-factor` · public · in `enrollment:t code:t` · → `activated:b` · Consume one activation-only proof and bind staff factor before normal sign-in
- `POST /auth/logout` · self · → `Receipt` · Revoke current session
- `GET /auth/me` · self · → `actor_id:u roles:a permissions:a expires_at:d` · Return effective permissions and session expiry
- `POST /auth/mfa/enroll` · self · in `enrollment:t code:t` · → `Receipt` · Verify second factor before privileged access
- `POST /auth/recover` · public · in `login:t` · → `Receipt` · Generic response and controlled recovery challenge
- `POST /auth/refresh` · self · → `token:t? expires_at:d` · Rotate current session and invalidate previous token
- `POST /auth/reset` · public · in `recovery:t password:t` · → `Receipt` · Invalidate prior sessions, preserve MFA requirements
- `GET /auth/sessions` · self · → `*session_record.id,device,created_at,expires_at,mfa_at` · Own active sessions only. Suppress token material
- `POST /auth/sessions/{id}/revoke` · self · → `Receipt` · Revoke selected own session and linked push registration
- `POST /auth/staff` · public · in `login:t password:t second_factor:t?` · → `token:t? expires_at:d` · Check employment, password and required MFA. Issue staff cookie on web
- `GET /departments` · SA · → `*Record_department` · Organization and queue boundary
- `POST /departments` · SA · in `code:t name_ar:t name_en:t active:b` · → `Receipt` · Organization and queue boundary
- `GET /departments/{id}` · SA · → `Record_department`
- `GET /grant-rules` · SA · in `role:@role?` · → `*Record_grant_rule` · Allowed operation within a role scope
- `POST /grant-rules` · SA · in `role:@role operation:t scope:own/assigned/department/related/organization active:b` · → `Receipt` · Allowed operation within a role scope
- `GET /grant-rules/{id}` · SA · → `Record_grant_rule`
- `POST /identities` · SA · in `login:t email:t kind:staff/contractor` · → `Receipt` · Create inactive identity with invitation. No default password
- `GET /roles` · SA · in `department:@department?` · → `*Record_role` · Predefined role with configurable permissions
- `POST /roles` · SA · in `code:t department:@department? label:t active:b` · → `Receipt` · Predefined role with configurable permissions
- `GET /roles/{id}` · SA · → `Record_role`
- `POST /roles/{id}/permissions` · SA · in `grants:ids reason:t` · → `Receipt` · Replace grant set atomically, revoke affected sessions, audit old and new scopes
- `GET /staff-roles` · SA · in `staff:@staff? role:@role?` · → `*Record_staff_role` · Effective role within one department
- `POST /staff-roles` · SA · in `staff:@staff role:@role starts:d ends:d?` · → `Receipt` · Effective role within one department
- `GET /staff-roles/{id}` · SA · → `Record_staff_role`
- `POST /identities/{id}/disable` · SA · in `reason:t` · → `Receipt` · Revoke roles and sessions and requeue tasks

## Mobile only (never call from the portal)

`POST /auth/challenges`, `POST /auth/verify`

## Records

Every record also has `id version created_at updated_at`.

- **principal** kind:[customer|staff|contractor] phone:phone? login:t? email:t? verified_at:d? state:[pending|active|suspended|closed]
- **session_record** actor:@principal device:t expires_at:d revoked_at:d? mfa_at:d?
- **challenge** actor:@principal? phone:phone purpose:[contact|login|register|dispatch|quote|step_up] target:u? revision:i? digest:t? expires_at:d attempts:i consumed_at:d?
- **department** code:t name_ar:t name_en:t active:b
- **role** code:t department:@department? label:t active:b
- **grant_rule** role:@role operation:t scope:[own|assigned|department|related|organization] active:b
- **staff_role** staff:@staff role:@role starts:d ends:d?
- **invitation** actor:@principal purpose:[activation|recovery] expires_at:d used_at:d?
