-- ==============================================================================
-- Migrasi: 20261227001100_harden_function_search_path_and_anon_execute.sql
-- Deskripsi: Mengunci search_path pada fungsi kalkulasi penyusutan serta
--            mencabut izin EXECUTE dari PUBLIC/anon pada RPC & helper RLS
--            SECURITY DEFINER dan dari PUBLIC/anon/authenticated pada fungsi
--            trigger untuk menuntaskan warning Security Advisor Supabase.
-- ==============================================================================

-- 1. Kunci search_path pada fungsi kalkulasi penyusutan
alter function public.calc_component_depreciation_schedule(numeric, numeric, int, date, numeric) set search_path = '';
alter function public.calc_component_manual_schedule(numeric, numeric, numeric, numeric, numeric, numeric, numeric, int, date) set search_path = '';

-- 2. Cabut izin EXECUTE dari PUBLIC dan anon pada seluruh RPC & helper RLS SECURITY DEFINER
--    (tetap pertahankan izin EXECUTE untuk role authenticated)
revoke execute on function public.activate_asset(uuid, text) from public, anon;
revoke execute on function public.approve_component_opening_balance(uuid, text, numeric, numeric, int, text) from public, anon;
revoke execute on function public.backfill_inventories_to_assets(uuid) from public, anon;
revoke execute on function public.cancel_component_opening_balance(uuid, text) from public, anon;
revoke execute on function public.current_org_id() from public, anon;
revoke execute on function public.get_period_financial_report(uuid, text, uuid) from public, anon;
revoke execute on function public.is_org_admin(uuid) from public, anon;
revoke execute on function public.is_org_member(uuid) from public, anon;
revoke execute on function public.is_org_owner(uuid) from public, anon;
revoke execute on function public.lock_accounting_period(uuid, text) from public, anon;
revoke execute on function public.post_depreciation_batch(uuid, text, text, text, text, text) from public, anon;
revoke execute on function public.preview_depreciation_posting(uuid, text) from public, anon;
revoke execute on function public.reverse_depreciation_batch(uuid, text) from public, anon;
revoke execute on function public.revise_component_parameters(uuid, numeric, numeric, int, date, numeric, text, text, text, uuid, numeric, boolean) from public, anon;
revoke execute on function public.set_bookkeeping_start_date(uuid, date) from public, anon;
revoke execute on function public.unlock_accounting_period(uuid, text, text) from public, anon;

grant execute on function public.activate_asset(uuid, text) to authenticated;
grant execute on function public.approve_component_opening_balance(uuid, text, numeric, numeric, int, text) to authenticated;
grant execute on function public.backfill_inventories_to_assets(uuid) to authenticated;
grant execute on function public.cancel_component_opening_balance(uuid, text) to authenticated;
grant execute on function public.current_org_id() to authenticated;
grant execute on function public.get_period_financial_report(uuid, text, uuid) to authenticated;
grant execute on function public.is_org_admin(uuid) to authenticated;
grant execute on function public.is_org_member(uuid) to authenticated;
grant execute on function public.is_org_owner(uuid) to authenticated;
grant execute on function public.lock_accounting_period(uuid, text) to authenticated;
grant execute on function public.post_depreciation_batch(uuid, text, text, text, text, text) to authenticated;
grant execute on function public.preview_depreciation_posting(uuid, text) to authenticated;
grant execute on function public.reverse_depreciation_batch(uuid, text) to authenticated;
grant execute on function public.revise_component_parameters(uuid, numeric, numeric, int, date, numeric, text, text, text, uuid, numeric, boolean) to authenticated;
grant execute on function public.set_bookkeeping_start_date(uuid, date) to authenticated;
grant execute on function public.unlock_accounting_period(uuid, text, text) to authenticated;

-- 3. Cabut izin EXECUTE langsung dari PUBLIC, anon, dan authenticated pada seluruh fungsi trigger
--    (trigger tetap berjalan otomatis melalui pemilik tabel)
revoke execute on function public.guard_last_org_admin() from public, anon, authenticated;
revoke execute on function public.sync_inventory_to_asset() from public, anon, authenticated;
revoke execute on function public.validate_asset_relations() from public, anon, authenticated;
revoke execute on function public.validate_component_delete() from public, anon, authenticated;
revoke execute on function public.validate_component_relations() from public, anon, authenticated;
revoke execute on function public.validate_expense_asset_allocations() from public, anon, authenticated;
