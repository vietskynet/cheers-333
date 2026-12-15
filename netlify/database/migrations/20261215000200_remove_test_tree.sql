-- Xoá đúng một cây thử do kiểm tra tự động tạo trên site thật lúc bàn giao (15/12/2026), rồi đặt lại bộ đếm
-- để cây của người tham gia đầu tiên mang số 1. Không đụng tới cây nào khác.
DELETE FROM xmas_trees WHERE event_id = 'vml-xmas-2026' AND seq = 1 AND name = 'Kiểm Thử Tự Động';
SELECT setval(pg_get_serial_sequence('xmas_trees', 'seq'), COALESCE((SELECT max(seq) FROM xmas_trees), 0) + 1, false);
