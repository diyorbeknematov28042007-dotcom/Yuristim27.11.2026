PRAGMA foreign_keys = ON;

INSERT INTO feature_flags (key, enabled, description) VALUES
  ('interactive_services', 1, 'Deterministic zero-credit interactive legal services with approved versioned rules')
ON CONFLICT(key) DO UPDATE SET enabled = excluded.enabled, description = excluded.description, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now');

INSERT INTO interactive_parameters (code, title_uz, title_ru, title_en, unit, current_version, updated_at) VALUES
  ('BHM', 'Bazaviy hisoblash miqdori', 'Базовая расчетная величина', 'Base calculation amount', 'UZS', 1, strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  ('MHEKM', 'Mehnatga haq to‘lashning eng kam miqdori', 'Минимальный размер оплаты труда', 'Minimum wage', 'UZS', 1, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'));

INSERT INTO interactive_parameter_versions (
  id, parameter_code, version, value_text, effective_from, status, official_url, verified_at, created_at
) VALUES
  ('parameter-bhm-2026-09', 'BHM', 1, '440000', '2026-09-01T00:00:00+05:00', 'approved', 'https://lex.uz/docs/-8283656', strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  ('parameter-mhekm-2026-09', 'MHEKM', 1, '1360000', '2026-09-01T00:00:00+05:00', 'approved', 'https://lex.uz/docs/-8283656', strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now'));

INSERT INTO interactive_rule_sets (code, service_code, title_uz, title_ru, title_en, state, current_version, updated_at) VALUES
  ('alimony.core', 'alimony', 'Aliment ulushi va indeksatsiyasi', 'Алименты и индексация', 'Alimony shares and indexation', 'partial', 1, strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  ('state_duty.registry', 'state_duty', 'Davlat boji stavkalari', 'Ставки государственной пошлины', 'State duty rates', 'blocked', NULL, strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  ('labor.compensation', 'labor', 'Mehnatga haq to‘lash koeffitsiyentlari', 'Коэффициенты оплаты труда', 'Labour pay multipliers', 'partial', 1, strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  ('deadline.fpc.general', 'deadline', 'Fuqarolik protsessual muddat qoidalari', 'Правила гражданских процессуальных сроков', 'Civil procedural deadline rules', 'partial', 1, strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  ('inheritance.core', 'inheritance', 'Meros ulushlari asoslari', 'Основы наследственных долей', 'Inheritance share foundations', 'partial', 1, strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  ('fine.registry', 'fine', 'Jarimalar stavkalari', 'Ставки штрафов', 'Fine rates', 'blocked', NULL, strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  ('jurisdiction.fpc.core', 'jurisdiction', 'Fuqarolik sudiga taalluqlilik', 'Подведомственность гражданскому суду', 'Civil court jurisdiction', 'partial', 1, strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  ('mortgage.math', 'mortgage', 'Ipoteka amortizatsiyasi', 'Амортизация ипотеки', 'Mortgage amortization', 'available', 1, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'));

INSERT INTO interactive_rule_versions (
  id, rule_code, version, status, formula_json, legal_basis_json, effective_from,
  verified_at, created_at
) VALUES
  ('rule-alimony-core-v1', 'alimony.core', 1, 'approved',
   '{"shares":{"1":[1,4],"2":[1,3],"3+":[1,2]},"minimumPerChildMilli":265,"indexation":"mhekm_proportional"}',
   '[{"title":"O‘zbekiston Respublikasi Oila kodeksi","provision":"99 va 144-moddalar","officialUrl":"https://lex.uz/docs/-104720","effectiveFrom":"2021-04-21","verifiedAt":"2026-11-29"}]',
   '2021-04-21T00:00:00+05:00', strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  ('rule-labor-compensation-v1', 'labor.compensation', 1, 'approved',
   '{"overtimeFirstTwoMilli":1500,"overtimeLaterMilli":2000,"nightMilli":1500,"holidayMilli":2000,"holidayWithDayOffMilli":1000}',
   '[{"title":"O‘zbekiston Respublikasi Mehnat kodeksi","provision":"262–264-moddalar","officialUrl":"https://lex.uz/docs/-6257288","effectiveFrom":"2023-04-30","verifiedAt":"2026-11-29"}]',
   '2023-04-30T00:00:00+05:00', strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  ('rule-deadline-fpc-v1', 'deadline.fpc.general', 1, 'approved',
   '{"startsNextDay":true,"rollNonWorkingEndForward":true,"timezone":"Asia/Tashkent"}',
   '[{"title":"O‘zbekiston Respublikasi Fuqarolik protsessual kodeksi","provision":"151–152-moddalar","officialUrl":"https://lex.uz/docs/-3517337","effectiveFrom":"2018-04-01","verifiedAt":"2026-11-29"}]',
   '2018-04-01T00:00:00+05:00', strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  ('rule-inheritance-core-v1', 'inheritance.core', 1, 'approved',
   '{"mandatoryShareMilli":500,"defaultSpouseCommonPropertyMilli":500}',
   '[{"title":"O‘zbekiston Respublikasi Fuqarolik kodeksi (ikkinchi qism)","provision":"1142–1143-moddalar","officialUrl":"https://lex.uz/docs/-180552","effectiveFrom":"1997-03-01","verifiedAt":"2026-11-29"},{"title":"Notarial harakatlarni amalga oshirish tartibi to‘g‘risida yo‘riqnoma","provision":"148-band","officialUrl":"https://lex.uz/docs/-4138215","effectiveFrom":"2019-01-05","verifiedAt":"2026-11-29"}]',
   '2019-01-05T00:00:00+05:00', strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  ('rule-jurisdiction-fpc-v1', 'jurisdiction.fpc.core', 1, 'approved',
   '{"civilIndividualDisputes":true,"connectedCivilEconomic":"civil","connectedCivilAdministrative":"cannot_combine"}',
   '[{"title":"O‘zbekiston Respublikasi Fuqarolik protsessual kodeksi","provision":"26–27-moddalar","officialUrl":"https://lex.uz/docs/-3517337","effectiveFrom":"2023-04-27","verifiedAt":"2026-11-29"}]',
   '2023-04-27T00:00:00+05:00', strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  ('rule-mortgage-math-v1', 'mortgage.math', 1, 'approved',
   '{"annuity":true,"differential":true,"prepayment":true,"rateSource":"user_contract"}',
   '[{"title":"Foydalanuvchi kiritgan bank shartlari asosidagi matematik amortizatsiya","provision":null,"officialUrl":null,"effectiveFrom":"1970-01-01","verifiedAt":"2026-11-29"}]',
   '1970-01-01T00:00:00+05:00', strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now'));

