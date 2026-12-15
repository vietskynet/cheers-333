-- /vmlXmas/ – Sing Your Xmas Tree. Mỗi dòng là một cây: tên, công thức tạo hình (recipe) và lời chúc. Không lưu âm thanh.
-- seq tăng dần do máy chủ cấp, dùng làm con trỏ (cursor) cho TV. (event_id, idem) chống ghi trùng khi điện thoại gửi lại.
CREATE TABLE IF NOT EXISTS xmas_trees (
  seq         bigserial   PRIMARY KEY,
  id          text        NOT NULL UNIQUE,
  event_id    text        NOT NULL,
  idem        text        NOT NULL,
  name        text        NOT NULL,
  recipe      text        NOT NULL,
  wish_id     smallint    NOT NULL,
  wish_text   text        NOT NULL,
  hidden      boolean     NOT NULL DEFAULT false,
  created_at  timestamptz NOT NULL DEFAULT now(),
  UNIQUE (event_id, idem)
);
CREATE INDEX IF NOT EXISTS xmas_trees_event_seq ON xmas_trees (event_id, seq);
