--
-- PostgreSQL database dump
--


-- Dumped from database version 17.5
-- Dumped by pg_dump version 17.11

-- Started on 2026-12-14 10:16:20

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- TOC entry 4 (class 2615 OID 2200)
-- Name: public; Type: SCHEMA; Schema: -; Owner: -
--



--
-- TOC entry 4948 (class 0 OID 0)
-- Dependencies: 4
-- Name: SCHEMA public; Type: COMMENT; Schema: -; Owner: -
--



--
-- TOC entry 225 (class 1255 OID 17080)
-- Name: atualizar_data_modificacao(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.atualizar_data_modificacao() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
    NEW.atualizado_em = NOW();
    RETURN NEW;
END;
$$;


--
-- TOC entry 226 (class 1255 OID 17110)
-- Name: concluir_manutencao_preventiva(bigint, date, character varying, text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.concluir_manutencao_preventiva(p_manutencao_id bigint, p_data_execucao date, p_tecnico_executor character varying, p_servico_realizado text DEFAULT NULL::text, p_observacoes text DEFAULT NULL::text) RETURNS TABLE(manutencao_id bigint, ultima_mp date, proxima_mp date, tipo_manutencao character varying)
    LANGUAGE plpgsql
    AS $$
DECLARE
    v_tipo_mp VARCHAR(3);
    v_proxima_mp_anterior DATE;
    v_nova_proxima_mp DATE;
BEGIN
    SELECT
        mp.tipo_mp,
        mp.data_proxima_mp
    INTO
        v_tipo_mp,
        v_proxima_mp_anterior
    FROM manutencoes_preventivas mp
    WHERE mp.id = p_manutencao_id
      AND mp.ativo = TRUE
      AND mp.excluido_em IS NULL;

    IF NOT FOUND THEN
        RAISE EXCEPTION
            'Manutenção preventiva não encontrada ou está inativa.';
    END IF;

    v_nova_proxima_mp :=
        CASE v_tipo_mp
            WHEN 'D' THEN p_data_execucao + 1
            WHEN 'S' THEN p_data_execucao + 7
            WHEN 'Q' THEN p_data_execucao + 15
            WHEN 'M' THEN (
                p_data_execucao + INTERVAL '1 month'
            )::DATE
            WHEN 'TM' THEN (
                p_data_execucao + INTERVAL '3 months'
            )::DATE
            WHEN 'A' THEN (
                p_data_execucao + INTERVAL '1 year'
            )::DATE
        END;

    INSERT INTO historico_manutencoes (
        manutencao_id,
        data_execucao,
        tecnico_executor,
        tipo_mp,
        data_proxima_mp_anterior,
        nova_data_proxima_mp,
        servico_realizado,
        observacoes
    )
    VALUES (
        p_manutencao_id,
        p_data_execucao,
        TRIM(p_tecnico_executor),
        v_tipo_mp,
        v_proxima_mp_anterior,
        v_nova_proxima_mp,
        p_servico_realizado,
        p_observacoes
    );

    UPDATE manutencoes_preventivas
    SET
        tecnico = TRIM(p_tecnico_executor),
        data_ultima_mp = p_data_execucao,
        data_proxima_mp = v_nova_proxima_mp
    WHERE id = p_manutencao_id;

    RETURN QUERY
    SELECT
        p_manutencao_id,
        p_data_execucao,
        v_nova_proxima_mp,
        v_tipo_mp;
END;
$$;


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- TOC entry 218 (class 1259 OID 17066)
-- Name: manutencoes_preventivas; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.manutencoes_preventivas (
    id bigint NOT NULL,
    linha character varying(100) NOT NULL,
    equipamento character varying(150) NOT NULL,
    tecnico character varying(150),
    numero_serial character varying(120) NOT NULL,
    modelo character varying(120) NOT NULL,
    tipo_mp character varying(3) NOT NULL,
    data_ultima_mp date,
    data_proxima_mp date NOT NULL,
    observacoes text,
    ativo boolean DEFAULT true NOT NULL,
    criado_em timestamp with time zone DEFAULT now() NOT NULL,
    atualizado_em timestamp with time zone DEFAULT now() NOT NULL,
    excluido_em timestamp with time zone,
    CONSTRAINT ck_datas_manutencao CHECK (((data_ultima_mp IS NULL) OR (data_proxima_mp >= data_ultima_mp))),
    CONSTRAINT manutencoes_preventivas_tipo_mp_check CHECK (((tipo_mp)::text = ANY ((ARRAY['D'::character varying, 'S'::character varying, 'Q'::character varying, 'M'::character varying, 'TM'::character varying, 'A'::character varying])::text[])))
);


--
-- TOC entry 221 (class 1259 OID 17099)
-- Name: vw_cartoes_manutencao; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.vw_cartoes_manutencao AS
 SELECT id,
    linha,
    equipamento,
    tecnico,
    numero_serial,
    modelo,
    (((numero_serial)::text || '/'::text) || (modelo)::text) AS serial_modelo,
    tipo_mp,
    data_ultima_mp,
    data_proxima_mp,
    observacoes,
    ativo,
        CASE
            WHEN (data_ultima_mp IS NULL) THEN NULL::text
            ELSE ((('WK-'::text || to_char((data_ultima_mp)::timestamp with time zone, 'IW'::text)) || '.'::text) || "right"(to_char((data_ultima_mp)::timestamp with time zone, 'IYYY'::text), 1))
        END AS ultima_mp_semana,
        CASE
            WHEN (data_proxima_mp IS NULL) THEN NULL::text
            ELSE ((('WK-'::text || to_char((data_proxima_mp)::timestamp with time zone, 'IW'::text)) || '.'::text) || "right"(to_char((data_proxima_mp)::timestamp with time zone, 'IYYY'::text), 1))
        END AS proxima_mp_semana,
        CASE
            WHEN (ativo = false) THEN 'INATIVA'::text
            WHEN (data_proxima_mp < CURRENT_DATE) THEN 'ATRASADA'::text
            WHEN (data_proxima_mp = CURRENT_DATE) THEN 'VENCE_HOJE'::text
            WHEN (data_proxima_mp <= (CURRENT_DATE + 7)) THEN 'PROXIMA'::text
            ELSE 'PROGRAMADA'::text
        END AS status_mp,
    criado_em,
    atualizado_em
   FROM public.manutencoes_preventivas
  WHERE (excluido_em IS NULL);


--
-- TOC entry 241 (class 1255 OID 17127)
-- Name: pesquisar_manutencoes_preventivas(text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.pesquisar_manutencoes_preventivas(p_termo text DEFAULT NULL::text) RETURNS SETOF public.vw_cartoes_manutencao
    LANGUAGE sql STABLE
    AS $$
    SELECT
        cartao.*
    FROM vw_cartoes_manutencao AS cartao
    WHERE
        NULLIF(TRIM(p_termo), '') IS NULL

        OR cartao.numero_serial ILIKE
            '%' || TRIM(p_termo) || '%'

        OR cartao.modelo ILIKE
            '%' || TRIM(p_termo) || '%'

        OR cartao.serial_modelo ILIKE
            '%' || TRIM(p_termo) || '%'

        OR cartao.equipamento ILIKE
            '%' || TRIM(p_termo) || '%'

        OR cartao.linha ILIKE
            '%' || TRIM(p_termo) || '%'

        OR cartao.tecnico ILIKE
            '%' || TRIM(p_termo) || '%'

    ORDER BY
        cartao.data_proxima_mp ASC,
        cartao.equipamento ASC;
$$;


--
-- TOC entry 240 (class 1255 OID 17126)
-- Name: reativar_manutencao_preventiva(bigint); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.reativar_manutencao_preventiva(p_manutencao_id bigint) RETURNS TABLE(id bigint, numero_serial character varying, modelo character varying, ativo boolean)
    LANGUAGE plpgsql
    AS $$
BEGIN
    RETURN QUERY
    UPDATE manutencoes_preventivas AS mp
    SET
        ativo = TRUE,
        excluido_em = NULL
    WHERE mp.id = p_manutencao_id
      AND mp.excluido_em IS NOT NULL
    RETURNING
        mp.id,
        mp.numero_serial,
        mp.modelo,
        mp.ativo;

    IF NOT FOUND THEN
        RAISE EXCEPTION
            'MP não encontrada ou já está ativa.';
    END IF;
END;
$$;


--
-- TOC entry 227 (class 1255 OID 17123)
-- Name: registrar_auditoria_manutencao(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.registrar_auditoria_manutencao() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
DECLARE
    v_acao VARCHAR(20);
BEGIN
    IF TG_OP = 'INSERT' THEN

        v_acao := 'CADASTRO';

        INSERT INTO auditoria_manutencoes (
            manutencao_id,
            acao,
            dados_anteriores,
            dados_novos
        )
        VALUES (
            NEW.id,
            v_acao,
            NULL,
            TO_JSONB(NEW)
        );

        RETURN NEW;

    ELSIF TG_OP = 'UPDATE' THEN

        IF OLD.excluido_em IS NULL
           AND NEW.excluido_em IS NOT NULL THEN

            v_acao := 'REMOCAO';

        ELSIF OLD.excluido_em IS NOT NULL
              AND NEW.excluido_em IS NULL THEN

            v_acao := 'REATIVACAO';

        ELSE
            v_acao := 'ATUALIZACAO';
        END IF;

        INSERT INTO auditoria_manutencoes (
            manutencao_id,
            acao,
            dados_anteriores,
            dados_novos
        )
        VALUES (
            NEW.id,
            v_acao,
            TO_JSONB(OLD),
            TO_JSONB(NEW)
        );

        RETURN NEW;
    END IF;

    RETURN NULL;
END;
$$;


--
-- TOC entry 239 (class 1255 OID 17125)
-- Name: remover_manutencao_preventiva(bigint); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.remover_manutencao_preventiva(p_manutencao_id bigint) RETURNS TABLE(id bigint, numero_serial character varying, modelo character varying, removido_em timestamp with time zone)
    LANGUAGE plpgsql
    AS $$
BEGIN
    RETURN QUERY
    UPDATE manutencoes_preventivas AS mp
    SET
        ativo = FALSE,
        excluido_em = NOW()
    WHERE mp.id = p_manutencao_id
      AND mp.excluido_em IS NULL
    RETURNING
        mp.id,
        mp.numero_serial,
        mp.modelo,
        mp.excluido_em;

    IF NOT FOUND THEN
        RAISE EXCEPTION
            'MP não encontrada ou já foi removida.';
    END IF;
END;
$$;


--
-- TOC entry 223 (class 1259 OID 17112)
-- Name: auditoria_manutencoes; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.auditoria_manutencoes (
    id bigint NOT NULL,
    manutencao_id bigint,
    acao character varying(20) NOT NULL,
    dados_anteriores jsonb,
    dados_novos jsonb,
    usuario_responsavel character varying(150),
    criado_em timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT auditoria_manutencoes_acao_check CHECK (((acao)::text = ANY ((ARRAY['CADASTRO'::character varying, 'ATUALIZACAO'::character varying, 'REMOCAO'::character varying, 'REATIVACAO'::character varying])::text[])))
);


--
-- TOC entry 222 (class 1259 OID 17111)
-- Name: auditoria_manutencoes_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.auditoria_manutencoes_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- TOC entry 4949 (class 0 OID 0)
-- Dependencies: 222
-- Name: auditoria_manutencoes_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.auditoria_manutencoes_id_seq OWNED BY public.auditoria_manutencoes.id;


--
-- TOC entry 220 (class 1259 OID 17083)
-- Name: historico_manutencoes; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.historico_manutencoes (
    id bigint NOT NULL,
    manutencao_id bigint NOT NULL,
    data_execucao date NOT NULL,
    tecnico_executor character varying(150) NOT NULL,
    tipo_mp character varying(3) NOT NULL,
    data_proxima_mp_anterior date,
    nova_data_proxima_mp date,
    servico_realizado text,
    observacoes text,
    criado_em timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT historico_manutencoes_tipo_mp_check CHECK (((tipo_mp)::text = ANY ((ARRAY['D'::character varying, 'S'::character varying, 'Q'::character varying, 'M'::character varying, 'TM'::character varying, 'A'::character varying])::text[])))
);


--
-- TOC entry 219 (class 1259 OID 17082)
-- Name: historico_manutencoes_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.historico_manutencoes_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- TOC entry 4950 (class 0 OID 0)
-- Dependencies: 219
-- Name: historico_manutencoes_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.historico_manutencoes_id_seq OWNED BY public.historico_manutencoes.id;


--
-- TOC entry 217 (class 1259 OID 17065)
-- Name: manutencoes_preventivas_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.manutencoes_preventivas_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- TOC entry 4951 (class 0 OID 0)
-- Dependencies: 217
-- Name: manutencoes_preventivas_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.manutencoes_preventivas_id_seq OWNED BY public.manutencoes_preventivas.id;


--
-- TOC entry 224 (class 1259 OID 17128)
-- Name: vw_resumo_manutencoes; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.vw_resumo_manutencoes AS
 SELECT count(*) FILTER (WHERE ((ativo = true) AND (excluido_em IS NULL))) AS total_ativas,
    count(*) FILTER (WHERE ((ativo = true) AND (excluido_em IS NULL) AND (data_proxima_mp < CURRENT_DATE))) AS atrasadas,
    count(*) FILTER (WHERE ((ativo = true) AND (excluido_em IS NULL) AND (data_proxima_mp = CURRENT_DATE))) AS vencem_hoje,
    count(*) FILTER (WHERE ((ativo = true) AND (excluido_em IS NULL) AND (data_proxima_mp > CURRENT_DATE) AND (data_proxima_mp <= (CURRENT_DATE + 7)))) AS proximos_7_dias,
    count(*) FILTER (WHERE ((ativo = true) AND (excluido_em IS NULL) AND (data_proxima_mp > (CURRENT_DATE + 7)))) AS programadas,
    count(*) FILTER (WHERE ((ativo = false) OR (excluido_em IS NOT NULL))) AS inativas
   FROM public.manutencoes_preventivas;


--
-- TOC entry 4772 (class 2604 OID 17115)
-- Name: auditoria_manutencoes id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.auditoria_manutencoes ALTER COLUMN id SET DEFAULT nextval('public.auditoria_manutencoes_id_seq'::regclass);


--
-- TOC entry 4770 (class 2604 OID 17086)
-- Name: historico_manutencoes id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.historico_manutencoes ALTER COLUMN id SET DEFAULT nextval('public.historico_manutencoes_id_seq'::regclass);


--
-- TOC entry 4766 (class 2604 OID 17069)
-- Name: manutencoes_preventivas id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.manutencoes_preventivas ALTER COLUMN id SET DEFAULT nextval('public.manutencoes_preventivas_id_seq'::regclass);


--
-- TOC entry 4791 (class 2606 OID 17121)
-- Name: auditoria_manutencoes auditoria_manutencoes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.auditoria_manutencoes
    ADD CONSTRAINT auditoria_manutencoes_pkey PRIMARY KEY (id);


--
-- TOC entry 4788 (class 2606 OID 17092)
-- Name: historico_manutencoes historico_manutencoes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.historico_manutencoes
    ADD CONSTRAINT historico_manutencoes_pkey PRIMARY KEY (id);


--
-- TOC entry 4785 (class 2606 OID 17078)
-- Name: manutencoes_preventivas manutencoes_preventivas_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.manutencoes_preventivas
    ADD CONSTRAINT manutencoes_preventivas_pkey PRIMARY KEY (id);


--
-- TOC entry 4792 (class 1259 OID 17122)
-- Name: idx_auditoria_manutencao_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_auditoria_manutencao_id ON public.auditoria_manutencoes USING btree (manutencao_id);


--
-- TOC entry 4789 (class 1259 OID 17098)
-- Name: idx_historico_data_execucao; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_historico_data_execucao ON public.historico_manutencoes USING btree (data_execucao);


--
-- TOC entry 4778 (class 1259 OID 17109)
-- Name: idx_mp_ativo; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_mp_ativo ON public.manutencoes_preventivas USING btree (ativo) WHERE (excluido_em IS NULL);


--
-- TOC entry 4779 (class 1259 OID 17108)
-- Name: idx_mp_data_proxima; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_mp_data_proxima ON public.manutencoes_preventivas USING btree (data_proxima_mp);


--
-- TOC entry 4780 (class 1259 OID 17106)
-- Name: idx_mp_equipamento; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_mp_equipamento ON public.manutencoes_preventivas USING btree (equipamento);


--
-- TOC entry 4781 (class 1259 OID 17107)
-- Name: idx_mp_linha; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_mp_linha ON public.manutencoes_preventivas USING btree (linha);


--
-- TOC entry 4782 (class 1259 OID 17105)
-- Name: idx_mp_modelo; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_mp_modelo ON public.manutencoes_preventivas USING btree (modelo);


--
-- TOC entry 4783 (class 1259 OID 17104)
-- Name: idx_mp_numero_serial; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_mp_numero_serial ON public.manutencoes_preventivas USING btree (numero_serial);


--
-- TOC entry 4786 (class 1259 OID 17079)
-- Name: uq_mp_serial_modelo; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX uq_mp_serial_modelo ON public.manutencoes_preventivas USING btree (lower(TRIM(BOTH FROM numero_serial)), lower(TRIM(BOTH FROM modelo))) WHERE (excluido_em IS NULL);


--
-- TOC entry 4794 (class 2620 OID 17081)
-- Name: manutencoes_preventivas trg_atualizar_data_modificacao; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_atualizar_data_modificacao BEFORE UPDATE ON public.manutencoes_preventivas FOR EACH ROW EXECUTE FUNCTION public.atualizar_data_modificacao();


--
-- TOC entry 4795 (class 2620 OID 17124)
-- Name: manutencoes_preventivas trg_auditoria_manutencoes; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_auditoria_manutencoes AFTER INSERT OR UPDATE ON public.manutencoes_preventivas FOR EACH ROW EXECUTE FUNCTION public.registrar_auditoria_manutencao();


--
-- TOC entry 4793 (class 2606 OID 17093)
-- Name: historico_manutencoes fk_historico_manutencao; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.historico_manutencoes
    ADD CONSTRAINT fk_historico_manutencao FOREIGN KEY (manutencao_id) REFERENCES public.manutencoes_preventivas(id) ON DELETE RESTRICT;


-- Completed on 2026-12-14 10:16:23

--
-- PostgreSQL database dump complete
--



