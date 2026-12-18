-- Run only in owner SQL Editor. Replace course-live-v1 with the formal campaign.
with x as(select data from sessions where campaign='course-live-v1')
select count(*) as started_sessions,
 count(*) filter(where (data->>'ending')::boolean) as ending_sessions,
 round(100.0*count(*) filter(where (data->>'ending')::boolean)/nullif(count(*),0),2) as completion_percent,
 count(*) filter(where (data->'intern'->>'done')::boolean) as intern_completed_denominator,
 round(100.0*count(*) filter(where (data->'intern'->>'risk')::boolean)/nullif(count(*) filter(where (data->'intern'->>'done')::boolean),0),2) as intern_risk_percent,
 count(*) filter(where (data->'ticket'->>'done')::boolean) as ticket_completed_denominator,
 round(100.0*count(*) filter(where (data->'ticket'->>'risk')::boolean)/nullif(count(*) filter(where (data->'ticket'->>'done')::boolean),0),2) as ticket_risk_percent,
 count(*) filter(where data->>'answer' is not null) as answer_denominator,
 round(100.0*count(*) filter(where data->>'answer'='B')/nullif(count(*) filter(where data->>'answer' is not null),0),2) as comprehension_percent,
 count(*) filter(where data->>'rating' is not null) as rating_denominator,
 round(avg((data->>'rating')::numeric),2) as average_rating from x;
-- Safe CSV: run this query in SQL Editor and export results. Do not export token_hash.
select id,campaign,received_at,updated_at,data from sessions where campaign='course-live-v1';
