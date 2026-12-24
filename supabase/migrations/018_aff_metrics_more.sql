-- 018: thêm số tự đếm cho KR (SPEC §9.5). Khoá cũ giữ nguyên nghĩa, không đổi dữ liệu. Chạy lại nhiều lần được.
-- Từ Ads-Hub: ads_spend (chi phí Ads), orders (số đơn), comm_ok (hoa hồng đã duyệt), roas.
-- Từ Workspace KQKD: paypal_in (thực nhận PayPal), topup (tiền nạp + phí, thuế), overhead (chi phí chung).
alter table public.key_results drop constraint if exists key_results_aff_metric_check;
alter table public.key_results add constraint key_results_aff_metric_check
  check (aff_metric in ('search', 'chon', 'dang_ky', 'duyet', 'test', 'win', 'profit', 'scale_ready', 'approval',
                        'ads_spend', 'orders', 'comm_ok', 'roas', 'paypal_in', 'topup', 'overhead'));
alter table public.key_actions drop constraint if exists key_actions_aff_metric_check;
alter table public.key_actions add constraint key_actions_aff_metric_check
  check (aff_metric in ('search', 'chon', 'dang_ky', 'duyet', 'test', 'win', 'profit', 'scale_ready', 'approval',
                        'ads_spend', 'orders', 'comm_ok', 'roas', 'paypal_in', 'topup', 'overhead'));
