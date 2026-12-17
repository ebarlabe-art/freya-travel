-- Després de l'autorització i aplicació de Personal. Només SELECT, sense dades reals.
-- Esperat: zero files. No substitueix els quatre clients autenticats.
with fixture as (
 select '00000000-0000-4000-8000-000000000001'::uuid as t,
 '00000000-0000-4000-8000-000000000002' as u
), samples as (
 select t, c, t::text||'/'||suffix as p, label, 'fixture.pdf' as filename, expected
 from fixture cross join lateral (values
 ('Personal', u||'-sample.pdf', 'sample', false),
 ('  PERSONAL ',u||'-sample.pdf','sample',false),
 ('Documentació',u||'-sample.pdf','sample',false),
 ('Passaport',u||'-sample.pdf','sample',false),
 ('Altres',u||'-sample.pdf','Targeta sanitària',false),
 ('Altres',u||'-DNI.pdf','sample',false),
 ('Vol','../'||u||'-sample.pdf','sample',false),
 ('Hotel',u||'-%2Fsample.pdf','sample',false),
 ('Altres',u||'-sample.pdf','sample',true),
 ('Entrada',u||'-sample.pdf','sample',true),
 ('Foto','photos/'||u||'-sample.jpg','sample',true),
 ('Foto','photos/'||u||'/'||u||'.heic','sample',true),
 ('Vol','flight-'||u||'/boarding_pass/'||repeat('a',64)||'-test.pdf','sample',true),
 ('baggage_tag','flight-'||u||'/baggage_tag/'||repeat('b',64)||'-test.png','sample',true)
 ) f(c,suffix,label,expected)
)
select c,p,label from samples
where document_guard.ordinary(t,c,p,label,filename) is distinct from expected;
