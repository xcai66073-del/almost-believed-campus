-- 管理员在 SQL Editor 执行。联调时把两个查询中的 course-live-v1 改为 course-test-v1。
select count(*) as started_sessions,
 count(*) filter (where reached_ending) as ending_sessions,
 count(*) filter (where gave_feedback) as feedback_sessions,
 round(100.0*avg(reached_ending::int),2) as completion_pct,
 count(intern_risk) as intern_decisions,
 round(100.0*avg(intern_risk::int),2) as intern_risk_pct,
 count(ticket_risk) as ticket_decisions,
 round(100.0*avg(ticket_risk::int),2) as ticket_risk_pct,
 count(answer) as answered,
 round(100.0*avg((answer='B')::int),2) as correct_pct,
 count(rating) as rated, round(avg(rating),2) as mean_rating
from campus_ad.results where campaign='course-live-v1';

-- 单独选中这条执行，下载查询结果 CSV。
select * from campus_ad.results where campaign='course-live-v1' order by received_at,session_id;
