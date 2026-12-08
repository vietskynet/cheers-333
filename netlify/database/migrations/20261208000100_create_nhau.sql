-- /NhauOnline/ – quán nhậu online "Đầu Đường Xó Chợ". Mỗi bàn (room) tối đa 12 ghế.
-- nhau_seats: ai đang ngồi ghế nào. Ghế tự trống khi người ngồi không còn gửi tín hiệu (seen_at cũ).
CREATE TABLE IF NOT EXISTS nhau_seats (
  room       text        NOT NULL,
  seat       smallint    NOT NULL,
  player_id  text        NOT NULL,
  name       text        NOT NULL,
  ch         smallint    NOT NULL DEFAULT 0,
  eaten      integer     NOT NULL DEFAULT 0,
  seen_at    timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (room, seat)
);
CREATE UNIQUE INDEX IF NOT EXISTS nhau_seats_player ON nhau_seats (room, player_id);

-- nhau_dishes: các món đã kêu của bàn trong lượt nhậu hiện tại. bites = số miếng, left_bites = còn lại.
CREATE TABLE IF NOT EXISTS nhau_dishes (
  id          bigserial   PRIMARY KEY,
  room        text        NOT NULL,
  dish        text        NOT NULL,
  price       integer     NOT NULL,
  bites       smallint    NOT NULL,
  left_bites  smallint    NOT NULL,
  by_name     text        NOT NULL,
  by_pid      text        NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS nhau_dishes_room ON nhau_dishes (room, id);

-- nhau_rooms: trạng thái chung của bàn: lần "dzô" gần nhất, lần tính tiền gần nhất.
CREATE TABLE IF NOT EXISTS nhau_rooms (
  room       text        PRIMARY KEY,
  cheer_n    integer     NOT NULL DEFAULT 0,
  cheer_by   text        NOT NULL DEFAULT '',
  cheer_at   timestamptz,
  pay_n      integer     NOT NULL DEFAULT 0,
  pay_total  integer     NOT NULL DEFAULT 0,
  pay_payer  text        NOT NULL DEFAULT '',
  pay_at     timestamptz,
  active_at  timestamptz NOT NULL DEFAULT now()
);
