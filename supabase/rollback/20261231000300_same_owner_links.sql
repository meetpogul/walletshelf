-- Removes the same-owner check from every table that has it.
drop function if exists public.enforce_same_owner() cascade;
