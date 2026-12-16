CREATE OR REPLACE FUNCTION public.hsj_agendar_cirurgia_com_triagem(p_surgery_id uuid, p_scheduled_date date, p_scheduled_time time without time zone, p_arrival_time time without time zone, p_location text, p_instructions text, p_scheduled_by_name text, p_answers jsonb, p_notes text DEFAULT NULL::text)
 RETURNS uuid
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  old_row public.surgeries%ROWTYPE;
  next_answers jsonb;
  new_reservations text;
  base_reservations text;
  marker text;
  details jsonb;
  is_v2 boolean;
  is_v3 boolean;
  specialty_name text;
BEGIN
  IF NOT (SELECT private.is_approved_staff()) THEN RAISE EXCEPTION 'Acesso não autorizado'; END IF;
  IF p_scheduled_date IS NULL OR p_scheduled_time IS NULL OR length(trim(coalesce(p_scheduled_by_name,'')))<2 OR nullif(trim(p_location),'') IS NULL OR nullif(trim(p_instructions),'') IS NULL THEN RAISE EXCEPTION 'Dados obrigatórios do agendamento incompletos'; END IF;
  IF p_answers IS NULL OR jsonb_typeof(p_answers)<>'object' THEN RAISE EXCEPTION 'Triagem inválida'; END IF;
  SELECT * INTO old_row FROM public.surgeries WHERE id=p_surgery_id AND active=true FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Atendimento não encontrado'; END IF;
  IF old_row.stage='concluida' THEN RAISE EXCEPTION 'Jornada já concluída'; END IF;
  is_v3 := coalesce(p_answers->>'form_version','')='3';
  is_v2 := coalesce(p_answers->>'form_version','') IN ('2','3');
  IF NOT is_v3 THEN RAISE EXCEPTION 'Atualize o aplicativo antes de registrar nova triagem'; END IF;
  IF coalesce(old_row.triage_answers->>'form_version','')='3' AND NOT is_v3 THEN RAISE EXCEPTION 'Atualize o aplicativo antes de editar este agendamento'; END IF;
  new_reservations := old_row.map_reservations;
  IF is_v2 THEN
    IF EXISTS(SELECT 1 FROM unnest(ARRAY['sintomas_combinados','acompanhante_orientado','pa_glicemia_v2','uso_diario','suspensao_orientada','exames_validos','exames_presenciais_orientado']) AS k WHERE coalesce(p_answers->>k,'') NOT IN ('SIM','NÃO')) THEN RAISE EXCEPTION 'Responda todas as perguntas da entrevista'; END IF;
    IF coalesce(p_answers->>'jejum_orientado','') NOT IN ('SIM','NÃO','NÃO SE APLICA') THEN RAISE EXCEPTION 'Informe a orientação de jejum'; END IF;
    IF coalesce(p_answers->>'jejum_registro_version','') <> '1' THEN RAISE EXCEPTION 'Atualize o aplicativo para registrar a triagem com horário do jejum'; END IF;
    IF EXISTS(SELECT 1 FROM unnest(ARRAY['alergias','cirurgias_previas','documentos']) AS k WHERE coalesce(p_answers->>k,'') NOT IN ('SIM','NÃO')) THEN RAISE EXCEPTION 'Responda alergias, cirurgias anteriores e orientações sobre documentos'; END IF;
    IF p_answers->>'alergias'='SIM' AND nullif(trim(coalesce(p_answers->>'alergias_detalhes','')),'') IS NULL THEN RAISE EXCEPTION 'Informe as alergias'; END IF;
    IF p_answers->>'suspensao_orientada'='SIM' AND nullif(trim(coalesce(p_answers->>'suspensao_detalhes','')),'') IS NULL THEN RAISE EXCEPTION 'Informe o medicamento cuja suspensão foi orientada'; END IF;
    IF p_answers->>'jejum_orientado'='SIM' THEN
      IF coalesce(p_answers->>'jejum_data','') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2} AND nullif(trim(coalesce(p_answers->>'medicamentos_detalhes','')),'') IS NULL THEN RAISE EXCEPTION 'Informe os medicamentos de uso diário'; END IF;
    IF p_answers->>'suspensao_orientada'='SIM' AND coalesce(p_answers->>'suspensao_seguida','') NOT IN ('SIM','NÃO') THEN RAISE EXCEPTION 'Informe se a orientação de suspensão foi seguida'; END IF;
    IF p_answers->>'suspensao_orientada'='NÃO' AND coalesce(p_answers->>'suspensao_seguida','')<>'NÃO SE APLICA' THEN RAISE EXCEPTION 'Resposta de suspensão incoerente'; END IF;
    specialty_name := upper(translate(coalesce(old_row.specialty,''),'áàâãéêíóôõúçÁÀÂÃÉÊÍÓÔÕÚÇ','aaaaeeioooucAAAAEEIOOOUC'));
    IF specialty_name ~ 'CIRURGIA[[:space:]]+GERAL|^GERAL$' AND coalesce(p_answers->>'anestesia_local','') NOT IN ('SIM','NÃO') THEN RAISE EXCEPTION 'Informe se a anestesia é local'; END IF;
    IF specialty_name LIKE '%UROLOG%' AND coalesce(p_answers->>'internacao_antecipada_urologia','') NOT IN ('SIM','NÃO') THEN RAISE EXCEPTION 'Informe se haverá internação antecipada da Urologia'; END IF;
    IF is_v3 THEN
      IF EXISTS(SELECT 1 FROM unnest(ARRAY['reserva_uti','reserva_sangue','internacao_antecipada']) AS k WHERE coalesce(p_answers->>k,'') NOT IN ('SIM','NÃO')) THEN RAISE EXCEPTION 'Informe SIM ou NÃO para reserva de UTI, reserva de sangue e internação antecipada'; END IF;
      IF specialty_name LIKE '%UROLOG%' AND p_answers->>'internacao_antecipada_urologia' IS DISTINCT FROM p_answers->>'internacao_antecipada' THEN RAISE EXCEPTION 'Internação antecipada divergente'; END IF;
    END IF;
    IF is_v3 OR specialty_name LIKE '%UROLOG%' THEN
      marker := substring(coalesce(old_row.map_reservations,'') FROM '[[][[]HSJ_EXTRA_V2:([A-Za-z0-9+/=]+)[]][]]');
      base_reservations := trim(regexp_replace(coalesce(old_row.map_reservations,''),'[[:space:]]*[[][[]HSJ_EXTRA_V2:[A-Za-z0-9+/=]+[]][]][[:space:]]*$',''));
      IF marker IS NOT NULL THEN
        details := convert_from(decode(marker,'base64'),'UTF8')::jsonb;
        IF jsonb_typeof(details)<>'object' THEN RAISE EXCEPTION 'Reservas do Mapa inválidas. Revise antes de salvar'; END IF;
      ELSE details := jsonb_build_object('notes',''); END IF;
      IF is_v3 THEN
        base_reservations := trim(regexp_replace(base_reservations,'(^|[|])[[:space:]]*RESERVA[[:space:]]+(DE[[:space:]]+)?(UTI|SANGUE)[[:space:]]*:[[:space:]]*(SIM|NÃO|NAO)([[:space:]]*[|]|[[:space:]]*$)','|','gi'));
        base_reservations := trim(regexp_replace(base_reservations,'(^|[|])[[:space:]]*RESERVA[[:space:]]+(DE[[:space:]]+)?(UTI|SANGUE)[[:space:]]*:[[:space:]]*(SIM|NÃO|NAO)([[:space:]]*[|]|[[:space:]]*$)','|','gi'),' |');
        base_reservations := concat_ws(' | ','RESERVA UTI: '||(p_answers->>'reserva_uti'),'RESERVA SANGUE: '||(p_answers->>'reserva_sangue'),nullif(base_reservations,''));
        details := jsonb_set(details,'{pre}',to_jsonb(p_answers->>'internacao_antecipada'),true);
      ELSE
        details := jsonb_set(details,'{pre}',to_jsonb(p_answers->>'internacao_antecipada_urologia'),true);
      END IF;
      new_reservations := concat_ws(chr(10),nullif(base_reservations,''),'[[HSJ_EXTRA_V2:'||regexp_replace(encode(convert_to(details::text,'UTF8'),'base64'),'[[:space:]]','','g')||']]');
    END IF;
    next_answers := p_answers; -- Histórico anterior preservado pelo trigger instalado.
  ELSE
    IF EXISTS(SELECT 1 FROM unnest(ARRAY['sintomas','gi_urina','pa_glicemia','medicamentos','suspensao_meds','alergias','cirurgias_previas','jejum','acompanhante','documentos']) AS k WHERE nullif(trim(coalesce(p_answers->>k,'')),'') IS NULL) THEN RAISE EXCEPTION 'Preencha as dez perguntas de triagem'; END IF;
    IF coalesce(old_row.triage_answers->>'form_version','')='2' THEN RAISE EXCEPTION 'Atualize o aplicativo antes de editar esta triagem'; END IF;
    next_answers := p_answers;
  END IF;
  INSERT INTO public.surgery_appointment_details(surgery_id,scheduled_date,scheduled_time,arrival_time,location,instructions,scheduled_by_name,scheduled_by,updated_at)
  VALUES(p_surgery_id,p_scheduled_date,p_scheduled_time,p_arrival_time,trim(p_location),trim(p_instructions),trim(p_scheduled_by_name),auth.uid(),now())
  ON CONFLICT(surgery_id) DO UPDATE SET scheduled_date=excluded.scheduled_date,scheduled_time=excluded.scheduled_time,arrival_time=excluded.arrival_time,location=excluded.location,instructions=excluded.instructions,scheduled_by_name=excluded.scheduled_by_name,scheduled_by=excluded.scheduled_by,updated_at=now();
  UPDATE public.surgeries SET triage_answers=next_answers,triage_notes=p_notes,triage_by=auth.uid(),triage_at=now(),surgery_date=p_scheduled_date,stage='mapa_cirurgico',map_reservations=new_reservations,updated_by=auth.uid(),updated_at=now() WHERE id=p_surgery_id;
  RETURN p_surgery_id;
END $function$
 OR coalesce(p_answers->>'jejum_hora','') !~ '^([01][0-9]|2[0-3]):[0-5][0-9] AND nullif(trim(coalesce(p_answers->>'medicamentos_detalhes','')),'') IS NULL THEN RAISE EXCEPTION 'Informe os medicamentos de uso diário'; END IF;
    IF p_answers->>'suspensao_orientada'='SIM' AND coalesce(p_answers->>'suspensao_seguida','') NOT IN ('SIM','NÃO') THEN RAISE EXCEPTION 'Informe se a orientação de suspensão foi seguida'; END IF;
    IF p_answers->>'suspensao_orientada'='NÃO' AND coalesce(p_answers->>'suspensao_seguida','')<>'NÃO SE APLICA' THEN RAISE EXCEPTION 'Resposta de suspensão incoerente'; END IF;
    specialty_name := upper(translate(coalesce(old_row.specialty,''),'áàâãéêíóôõúçÁÀÂÃÉÊÍÓÔÕÚÇ','aaaaeeioooucAAAAEEIOOOUC'));
    IF specialty_name ~ 'CIRURGIA[[:space:]]+GERAL|^GERAL$' AND coalesce(p_answers->>'anestesia_local','') NOT IN ('SIM','NÃO') THEN RAISE EXCEPTION 'Informe se a anestesia é local'; END IF;
    IF specialty_name LIKE '%UROLOG%' AND coalesce(p_answers->>'internacao_antecipada_urologia','') NOT IN ('SIM','NÃO') THEN RAISE EXCEPTION 'Informe se haverá internação antecipada da Urologia'; END IF;
    IF is_v3 THEN
      IF EXISTS(SELECT 1 FROM unnest(ARRAY['reserva_uti','reserva_sangue','internacao_antecipada']) AS k WHERE coalesce(p_answers->>k,'') NOT IN ('SIM','NÃO')) THEN RAISE EXCEPTION 'Informe SIM ou NÃO para reserva de UTI, reserva de sangue e internação antecipada'; END IF;
      IF specialty_name LIKE '%UROLOG%' AND p_answers->>'internacao_antecipada_urologia' IS DISTINCT FROM p_answers->>'internacao_antecipada' THEN RAISE EXCEPTION 'Internação antecipada divergente'; END IF;
    END IF;
    IF is_v3 OR specialty_name LIKE '%UROLOG%' THEN
      marker := substring(coalesce(old_row.map_reservations,'') FROM '[[][[]HSJ_EXTRA_V2:([A-Za-z0-9+/=]+)[]][]]');
      base_reservations := trim(regexp_replace(coalesce(old_row.map_reservations,''),'[[:space:]]*[[][[]HSJ_EXTRA_V2:[A-Za-z0-9+/=]+[]][]][[:space:]]*$',''));
      IF marker IS NOT NULL THEN
        details := convert_from(decode(marker,'base64'),'UTF8')::jsonb;
        IF jsonb_typeof(details)<>'object' THEN RAISE EXCEPTION 'Reservas do Mapa inválidas. Revise antes de salvar'; END IF;
      ELSE details := jsonb_build_object('notes',''); END IF;
      IF is_v3 THEN
        base_reservations := trim(regexp_replace(base_reservations,'(^|[|])[[:space:]]*RESERVA[[:space:]]+(DE[[:space:]]+)?(UTI|SANGUE)[[:space:]]*:[[:space:]]*(SIM|NÃO|NAO)([[:space:]]*[|]|[[:space:]]*$)','|','gi'));
        base_reservations := trim(regexp_replace(base_reservations,'(^|[|])[[:space:]]*RESERVA[[:space:]]+(DE[[:space:]]+)?(UTI|SANGUE)[[:space:]]*:[[:space:]]*(SIM|NÃO|NAO)([[:space:]]*[|]|[[:space:]]*$)','|','gi'),' |');
        base_reservations := concat_ws(' | ','RESERVA UTI: '||(p_answers->>'reserva_uti'),'RESERVA SANGUE: '||(p_answers->>'reserva_sangue'),nullif(base_reservations,''));
        details := jsonb_set(details,'{pre}',to_jsonb(p_answers->>'internacao_antecipada'),true);
      ELSE
        details := jsonb_set(details,'{pre}',to_jsonb(p_answers->>'internacao_antecipada_urologia'),true);
      END IF;
      new_reservations := concat_ws(chr(10),nullif(base_reservations,''),'[[HSJ_EXTRA_V2:'||regexp_replace(encode(convert_to(details::text,'UTF8'),'base64'),'[[:space:]]','','g')||']]');
    END IF;
    next_answers := coalesce(old_row.triage_answers,'{}'::jsonb)||p_answers;
  ELSE
    IF EXISTS(SELECT 1 FROM unnest(ARRAY['sintomas','gi_urina','pa_glicemia','medicamentos','suspensao_meds','alergias','cirurgias_previas','jejum','acompanhante','documentos']) AS k WHERE nullif(trim(coalesce(p_answers->>k,'')),'') IS NULL) THEN RAISE EXCEPTION 'Preencha as dez perguntas de triagem'; END IF;
    IF coalesce(old_row.triage_answers->>'form_version','')='2' THEN RAISE EXCEPTION 'Atualize o aplicativo antes de editar esta triagem'; END IF;
    next_answers := p_answers;
  END IF;
  INSERT INTO public.surgery_appointment_details(surgery_id,scheduled_date,scheduled_time,arrival_time,location,instructions,scheduled_by_name,scheduled_by,updated_at)
  VALUES(p_surgery_id,p_scheduled_date,p_scheduled_time,p_arrival_time,trim(p_location),trim(p_instructions),trim(p_scheduled_by_name),auth.uid(),now())
  ON CONFLICT(surgery_id) DO UPDATE SET scheduled_date=excluded.scheduled_date,scheduled_time=excluded.scheduled_time,arrival_time=excluded.arrival_time,location=excluded.location,instructions=excluded.instructions,scheduled_by_name=excluded.scheduled_by_name,scheduled_by=excluded.scheduled_by,updated_at=now();
  UPDATE public.surgeries SET triage_answers=next_answers,triage_notes=p_notes,triage_by=auth.uid(),triage_at=now(),surgery_date=p_scheduled_date,stage='mapa_cirurgico',map_reservations=new_reservations,updated_by=auth.uid(),updated_at=now() WHERE id=p_surgery_id;
  RETURN p_surgery_id;
END $function$
 THEN RAISE EXCEPTION 'Informe data e horário orientados para início do jejum'; END IF;
      PERFORM (p_answers->>'jejum_data')::date, (p_answers->>'jejum_hora')::time;
    ELSIF p_answers->>'jejum_orientado'='NÃO SE APLICA' AND nullif(trim(coalesce(p_answers->>'jejum_justificativa','')),'') IS NULL THEN RAISE EXCEPTION 'Justifique por que o jejum não se aplica conforme orientação da equipe'; END IF;
    IF p_answers->>'uso_diario'='SIM' AND nullif(trim(coalesce(p_answers->>'medicamentos_detalhes','')),'') IS NULL THEN RAISE EXCEPTION 'Informe os medicamentos de uso diário'; END IF;
    IF p_answers->>'suspensao_orientada'='SIM' AND coalesce(p_answers->>'suspensao_seguida','') NOT IN ('SIM','NÃO') THEN RAISE EXCEPTION 'Informe se a orientação de suspensão foi seguida'; END IF;
    IF p_answers->>'suspensao_orientada'='NÃO' AND coalesce(p_answers->>'suspensao_seguida','')<>'NÃO SE APLICA' THEN RAISE EXCEPTION 'Resposta de suspensão incoerente'; END IF;
    specialty_name := upper(translate(coalesce(old_row.specialty,''),'áàâãéêíóôõúçÁÀÂÃÉÊÍÓÔÕÚÇ','aaaaeeioooucAAAAEEIOOOUC'));
    IF specialty_name ~ 'CIRURGIA[[:space:]]+GERAL|^GERAL$' AND coalesce(p_answers->>'anestesia_local','') NOT IN ('SIM','NÃO') THEN RAISE EXCEPTION 'Informe se a anestesia é local'; END IF;
    IF specialty_name LIKE '%UROLOG%' AND coalesce(p_answers->>'internacao_antecipada_urologia','') NOT IN ('SIM','NÃO') THEN RAISE EXCEPTION 'Informe se haverá internação antecipada da Urologia'; END IF;
    IF is_v3 THEN
      IF EXISTS(SELECT 1 FROM unnest(ARRAY['reserva_uti','reserva_sangue','internacao_antecipada']) AS k WHERE coalesce(p_answers->>k,'') NOT IN ('SIM','NÃO')) THEN RAISE EXCEPTION 'Informe SIM ou NÃO para reserva de UTI, reserva de sangue e internação antecipada'; END IF;
      IF specialty_name LIKE '%UROLOG%' AND p_answers->>'internacao_antecipada_urologia' IS DISTINCT FROM p_answers->>'internacao_antecipada' THEN RAISE EXCEPTION 'Internação antecipada divergente'; END IF;
    END IF;
    IF is_v3 OR specialty_name LIKE '%UROLOG%' THEN
      marker := substring(coalesce(old_row.map_reservations,'') FROM '[[][[]HSJ_EXTRA_V2:([A-Za-z0-9+/=]+)[]][]]');
      base_reservations := trim(regexp_replace(coalesce(old_row.map_reservations,''),'[[:space:]]*[[][[]HSJ_EXTRA_V2:[A-Za-z0-9+/=]+[]][]][[:space:]]*$',''));
      IF marker IS NOT NULL THEN
        details := convert_from(decode(marker,'base64'),'UTF8')::jsonb;
        IF jsonb_typeof(details)<>'object' THEN RAISE EXCEPTION 'Reservas do Mapa inválidas. Revise antes de salvar'; END IF;
      ELSE details := jsonb_build_object('notes',''); END IF;
      IF is_v3 THEN
        base_reservations := trim(regexp_replace(base_reservations,'(^|[|])[[:space:]]*RESERVA[[:space:]]+(DE[[:space:]]+)?(UTI|SANGUE)[[:space:]]*:[[:space:]]*(SIM|NÃO|NAO)([[:space:]]*[|]|[[:space:]]*$)','|','gi'));
        base_reservations := trim(regexp_replace(base_reservations,'(^|[|])[[:space:]]*RESERVA[[:space:]]+(DE[[:space:]]+)?(UTI|SANGUE)[[:space:]]*:[[:space:]]*(SIM|NÃO|NAO)([[:space:]]*[|]|[[:space:]]*$)','|','gi'),' |');
        base_reservations := concat_ws(' | ','RESERVA UTI: '||(p_answers->>'reserva_uti'),'RESERVA SANGUE: '||(p_answers->>'reserva_sangue'),nullif(base_reservations,''));
        details := jsonb_set(details,'{pre}',to_jsonb(p_answers->>'internacao_antecipada'),true);
      ELSE
        details := jsonb_set(details,'{pre}',to_jsonb(p_answers->>'internacao_antecipada_urologia'),true);
      END IF;
      new_reservations := concat_ws(chr(10),nullif(base_reservations,''),'[[HSJ_EXTRA_V2:'||regexp_replace(encode(convert_to(details::text,'UTF8'),'base64'),'[[:space:]]','','g')||']]');
    END IF;
    next_answers := coalesce(old_row.triage_answers,'{}'::jsonb)||p_answers;
  ELSE
    IF EXISTS(SELECT 1 FROM unnest(ARRAY['sintomas','gi_urina','pa_glicemia','medicamentos','suspensao_meds','alergias','cirurgias_previas','jejum','acompanhante','documentos']) AS k WHERE nullif(trim(coalesce(p_answers->>k,'')),'') IS NULL) THEN RAISE EXCEPTION 'Preencha as dez perguntas de triagem'; END IF;
    IF coalesce(old_row.triage_answers->>'form_version','')='2' THEN RAISE EXCEPTION 'Atualize o aplicativo antes de editar esta triagem'; END IF;
    next_answers := p_answers;
  END IF;
  INSERT INTO public.surgery_appointment_details(surgery_id,scheduled_date,scheduled_time,arrival_time,location,instructions,scheduled_by_name,scheduled_by,updated_at)
  VALUES(p_surgery_id,p_scheduled_date,p_scheduled_time,p_arrival_time,trim(p_location),trim(p_instructions),trim(p_scheduled_by_name),auth.uid(),now())
  ON CONFLICT(surgery_id) DO UPDATE SET scheduled_date=excluded.scheduled_date,scheduled_time=excluded.scheduled_time,arrival_time=excluded.arrival_time,location=excluded.location,instructions=excluded.instructions,scheduled_by_name=excluded.scheduled_by_name,scheduled_by=excluded.scheduled_by,updated_at=now();
  UPDATE public.surgeries SET triage_answers=next_answers,triage_notes=p_notes,triage_by=auth.uid(),triage_at=now(),surgery_date=p_scheduled_date,stage='mapa_cirurgico',map_reservations=new_reservations,updated_by=auth.uid(),updated_at=now() WHERE id=p_surgery_id;
  RETURN p_surgery_id;
END $function$
;
