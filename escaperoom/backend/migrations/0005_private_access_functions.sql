-- 0005_private_access_functions.sql
-- SECURITY DEFINER access points for private puzzle data.

CREATE OR REPLACE FUNCTION cyber_private.get_validation_spec(p_puzzle_id uuid)
RETURNS jsonb
LANGUAGE sql
SECURITY DEFINER
SET search_path = cyber_private, public
AS $$
    SELECT spec_json
    FROM cyber_private.validation_specs
    WHERE puzzle_id = p_puzzle_id;
$$;

CREATE OR REPLACE FUNCTION cyber_private.get_hint(p_puzzle_id uuid, p_tier integer)
RETURNS text
LANGUAGE sql
SECURITY DEFINER
SET search_path = cyber_private, public
AS $$
    SELECT text
    FROM cyber_private.hints
    WHERE puzzle_id = p_puzzle_id
      AND tier = p_tier;
$$;

REVOKE EXECUTE ON FUNCTION cyber_private.get_validation_spec(uuid) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION cyber_private.get_hint(uuid, integer) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION cyber_private.get_validation_spec(uuid) TO cyber_api;
GRANT EXECUTE ON FUNCTION cyber_private.get_hint(uuid, integer) TO cyber_api;
