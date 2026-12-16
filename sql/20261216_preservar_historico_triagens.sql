-- Apply and test in a staging database before production.
-- No changes to RLS or existing grants; history stays in the existing protected record.
BEGIN;
CREATE OR REPLACE FUNCTION private.hsj_preservar_historico_triagens()
RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER SET search_path = pg_catalog, pg_temp
AS $$
DECLARE
  prior_answers jsonb := coalesce(OLD.triage_answers, '{}'::jsonb);
  next_answers jsonb := coalesce(NEW.triage_answers, '{}'::jsonb);
  history jsonb;
BEGIN
  history := prior_answers->'hsj_historico_triagens';
  IF jsonb_typeof(history) IS DISTINCT FROM 'array' THEN history := '[]'::jsonb; END IF;
  -- Never accept client-supplied replacement of archived interviews.
  IF NEW.triage_at IS DISTINCT FROM OLD.triage_at THEN
    IF OLD.triage_at IS NOT NULL AND jsonb_typeof(prior_answers)='object' AND prior_answers - 'hsj_historico_triagens' <> '{}'::jsonb THEN
      history := history || jsonb_build_array(jsonb_build_object(
        'data', OLD.triage_at,
        'respostas', prior_answers - 'hsj_historico_triagens',
        'observacoes', OLD.triage_notes,
        'profissional', prior_answers->>'entrevistador_nome',
        'profissional_id', OLD.triage_by,
        'procedimento', coalesce(prior_answers->>'procedimento_registrado',OLD.procedure_name),
        'especialidade', coalesce(prior_answers->>'especialidade_registrada',OLD.specialty)
      ));
    END IF;
    -- Older app versions must not inherit a previous respondent's identity.
    IF nullif(next_answers->>'entrevista_id','') IS NULL OR next_answers->>'entrevista_id' IS NOT DISTINCT FROM prior_answers->>'entrevista_id' THEN
      next_answers := next_answers - ARRAY['entrevista_id','entrevistado_tipo','entrevistado_nome','entrevistado_vinculo','entrevistador_nome','orientacoes_registradas','data_cirurgia_registrada','procedimento_registrado','especialidade_registrada'];
    ELSE
      IF coalesce(next_answers->>'entrevistado_tipo','') NOT IN ('paciente','terceiro')
         OR length(trim(coalesce(next_answers->>'entrevistado_nome',''))) < 2
         OR (next_answers->>'entrevistado_tipo'='terceiro' AND nullif(trim(coalesce(next_answers->>'entrevistado_vinculo','')),'') IS NULL)
      THEN RAISE EXCEPTION 'Identificação do entrevistado incompleta'; END IF;
      IF next_answers->>'entrevistado_tipo'='paciente' THEN
        next_answers := jsonb_set(next_answers,'{entrevistado_nome}',to_jsonb(NEW.patient_name),true);
        next_answers := jsonb_set(next_answers,'{entrevistado_vinculo}','""'::jsonb,true);
      END IF;
    END IF;
    NEW.triage_answers := jsonb_set(next_answers,'{hsj_historico_triagens}',history,true);
  ELSIF NEW.triage_answers IS DISTINCT FROM OLD.triage_answers THEN
    IF history <> '[]'::jsonb THEN
      NEW.triage_answers := jsonb_set(next_answers,'{hsj_historico_triagens}',history,true);
    ELSE
      NEW.triage_answers := next_answers - 'hsj_historico_triagens';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION private.hsj_preservar_historico_triagens() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS hsj_preservar_historico_triagens ON public.surgeries;
CREATE TRIGGER hsj_preservar_historico_triagens BEFORE UPDATE OF triage_answers, triage_at ON public.surgeries
FOR EACH ROW EXECUTE FUNCTION private.hsj_preservar_historico_triagens();
COMMIT;
