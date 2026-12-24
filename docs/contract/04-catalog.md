# 04 Configuration and service catalog

Grep this file, do not read it whole. Notation: `00-common.md`. List ops (`→ *`) also take `cursor limit updated_after`.

## Portal operations

- `GET /answers` · CS,Technical,Ops,QC · in `submission:@submission? question:@question?` · → `*Record_answer` · One typed response including unknown and inapplicable
- `GET /answers/{id}` · CS,Technical,Ops,QC · → `Record_answer`
- `GET /bundle-items` · SA · in `bundle:@lookup? service:@service?` · → `*Record_bundle_item` · Catalog grouping only
- `POST /bundle-items` · SA · in `bundle:@lookup service:@service` · → `Receipt` · Catalog grouping only
- `GET /bundle-items/{id}` · SA · → `Record_bundle_item`
- `GET /eligibilities` · SA · in `service:@service? make:@lookup? model:@lookup?` · → `*Record_eligibility` · Allowed vehicle family and year range
- `POST /eligibilities` · SA · in `service:@service make:@lookup model:@lookup? from_year:i? to_year:i?` · → `Receipt` · Allowed vehicle family and year range
- `GET /eligibilities/{id}` · SA · → `Record_eligibility`
- `POST /forms` · Customer,Rep,CS,Engineer,Tech,Driver,QC,Workshop,Technical,Ops · in `template:u request:u? work:u? handover:u? answers:answers captured:d` · → `Receipt` · Validate against pinned accessible revision. Restricted forms cannot be submitted by customer
- `POST /forms/{id}/link` · Customer,Rep,CS,Technical,Driver,QC,Ops · in `item:u? handover:u? work:u?` · → `Receipt` · Check pinned template, parent and answer schema before final use
- `GET /lookups` · SA · in `parent:@lookup?` · → `*Record_lookup` · Bilingual reference option with parent hierarchy
- `POST /lookups` · SA · in `family:t code:t parent:@lookup? label_en:t label_ar:t active:b` · → `Receipt` · Bilingual reference option with parent hierarchy
- `GET /lookups/{id}` · SA · → `Record_lookup`
- `GET /policies` · Finance,SA · in `approved_by:@staff? state:draft/approved/retired?` · → `*Record_policy` · Approved configuration revision including fees and thresholds
- `POST /policies` · SA,Finance · in `family:t scope:t revision:i values:j effective_at:d?` · → `Receipt` · Approved configuration revision including fees and thresholds
- `GET /policies/{id}` · Finance,SA · → `Record_policy`
- `POST /policies/{id}/approve` · SA,Finance · in `reason:t` · → `Receipt` · Check authority and decision evidence before activation
- `POST /policies/{id}/retire` · SA · in `reason:t` · → `Receipt` · Block affected new offers until a replacement is approved
- `GET /questions` · SA · in `template:@template?` · → `*Record_question` · Typed field or checklist criterion
- `POST /questions` · SA · in `template:@template code:t position:i label_en:t label_ar:t kind:text/number/choice/boolean/photo/date/location required:b options:a? condition:j? critical:b` · → `Receipt` · Typed field or checklist criterion
- `GET /questions/{id}` · SA · → `Record_question`
- `GET /reference/{family}` · public · in `parent:u?` · → `*lookup.id,code,parent,label_en,label_ar` · Public families only. Filter active, published options
- `GET /services` · SA · in `category:@lookup? workflow:@template? intake:@template? diagnosis:@template? qc:@template? pricing:@policy?` · → `*Record_service` · One version of an offered service
- `POST /services` · SA · in `code:t revision:i category:@lookup name_en:t name_ar:t description_en:t description_ar:t priority:emergency/scheduled/either methods:a price_mode:fixed/range/review low:m? high:m? minutes:i? workflow:@template intake:@template diagnosis:@template? qc:@template pricing:@policy` · → `Receipt` · One version of an offered service
- `GET /services/{id}` · SA · → `Record_service`
- `POST /services/{id}/activate` · SA · → `Receipt` · Require published forms, workflow, QC and effective pricing
- `POST /services/{id}/retire` · SA · in `reason:t` · → `Receipt` · Disable new requests without modifying approved scope
- `GET /submissions` · CS,Technical,Ops,QC · in `template:@template? request:@request? work:@work_order? handover:@handover? author:@principal?` · → `*Record_submission` · Pinned form response with capture attribution
- `GET /submissions/{id}` · CS,Technical,Ops,QC · → `Record_submission`
- `GET /templates` · SA · in `state:draft/published/retired?` · → `*Record_template` · Immutable published workflow or form revision
- `POST /templates` · SA · in `kind:intake/condition/diagnosis/qc/workflow code:t revision:i rules:j` · → `Receipt` · Immutable published workflow or form revision
- `GET /templates/{id}` · SA · → `Record_template`
- `GET /templates/{id}/fields` · Employee · → `*question.id,code,position,label_en,label_ar,kind,options,condition,required,critical` · Require assignment to authorized task and template revision
- `POST /templates/{id}/publish` · SA · → `Receipt` · Freeze revision after validating conditions and option dependencies
- `POST /templates/{id}/retire` · SA · in `reason:t` · → `Receipt` · Block active dependencies and retain published evidence

## Mobile only (never call from the portal)

`GET /catalog`, `GET /catalog/lookups`, `GET /catalog/{id}/questions`, `GET /emergency/{id}/questionnaire`

## Records

Every record also has `id version created_at updated_at`.

- **lookup** family:t code:t parent:@lookup? label_en:t label_ar:t active:b
- **policy** family:t scope:t revision:i values:j effective_at:d? approved_by:@staff? state:[draft|approved|retired]
- **service** code:t revision:i category:@lookup name_en:t name_ar:t description_en:t description_ar:t priority:[emergency|scheduled|either] methods:j price_mode:[fixed|range|review] low:m? high:m? minutes:i? workflow:@template intake:@template diagnosis:@template? qc:@template pricing:@policy active:b
- **eligibility** service:@service make:@lookup model:@lookup? from_year:i? to_year:i?
- **bundle_item** bundle:@lookup service:@service
- **template** kind:[intake|condition|diagnosis|qc|workflow] code:t revision:i rules:j state:[draft|published|retired]
- **question** template:@template code:t position:i label_en:t label_ar:t kind:[text|number|choice|boolean|photo|date|location] required:b options:j? condition:j? critical:b
- **submission** template:@template request:@request? work:@work_order? handover:@handover? author:@principal? captured:d
- **answer** submission:@submission question:@question status:[answered|unknown|na] value:j? note:t?
