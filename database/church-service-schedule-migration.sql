-- Church service schedule management
-- Existing service_schedules table is retained; these are initial website entries.
INSERT INTO service_schedules (title,day_of_week,start_time,end_time,venue,description,is_active)
SELECT 'Celebration Service',0,'08:00','11:00','Main Auditorium','Come experience uplifting worship and a life-giving message.',TRUE
WHERE NOT EXISTS (SELECT 1 FROM service_schedules WHERE title='Celebration Service');
INSERT INTO service_schedules (title,day_of_week,start_time,end_time,venue,description,is_active)
SELECT 'Midweek Encounter',3,'18:00','20:00','Main Auditorium','A refreshing time in the Word, prayer and fellowship.',TRUE
WHERE NOT EXISTS (SELECT 1 FROM service_schedules WHERE title='Midweek Encounter');
INSERT INTO service_schedules (title,day_of_week,start_time,end_time,venue,description,is_active)
SELECT 'Prayer & Prophetic Night',5,'21:00','00:00','Main Auditorium','Join us as we seek God together in prayer and worship.',TRUE
WHERE NOT EXISTS (SELECT 1 FROM service_schedules WHERE title='Prayer & Prophetic Night');
