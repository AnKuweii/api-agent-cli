-- =======================================
-- 仿12306火车票系统 - 初始数据
-- =======================================

-- ====== 用户（密码都是 123456，BCrypt 加密） ======
-- BCrypt($2a$10$... 代表 "123456")
-- BCrypt hash for '123456' => $2b$12$faEpfX6ZR/rrQWgG2OIRGe/GwTwNwYXVRtE4bvfE7BZCHUhpv1foy
INSERT IGNORE INTO t_user (username, password, real_name, id_card, phone, role)
VALUES
('admin', '$2b$12$faEpfX6ZR/rrQWgG2OIRGe/GwTwNwYXVRtE4bvfE7BZCHUhpv1foy', '管理员', '110101199001011234', '13800000000', 'ADMIN'),
('test', '$2b$12$faEpfX6ZR/rrQWgG2OIRGe/GwTwNwYXVRtE4bvfE7BZCHUhpv1foy', '张三', '320102199505056789', '13900001111', 'USER'),
('alice', '$2b$12$faEpfX6ZR/rrQWgG2OIRGe/GwTwNwYXVRtE4bvfE7BZCHUhpv1foy', '李丽', '440103199803031234', '13700002222', 'USER');

-- ====== 车站 ======
INSERT IGNORE INTO t_station (name, code, city) VALUES
('北京南',  'BJP',  '北京'),
('北京西',  'BXP',  '北京'),
('天津',    'TJP',  '天津'),
('济南西',  'JNK',  '济南'),
('南京南',  'NKH',  '南京'),
('上海虹桥','SHH',  '上海'),
('上海',    'SHH2', '上海'),
('杭州东',  'HZH',  '杭州'),
('郑州东',  'ZAF',  '郑州'),
('武汉',    'WHN',  '武汉'),
('广州南',  'GZQ',  '广州'),
('深圳北',  'SZQ',  '深圳'),
('西安北',  'XAY',  '西安'),
('成都东',  'CDW',  '成都'),
('重庆北',  'CQW',  '重庆'),
('长沙南',  'CWQ',  '长沙'),
('南昌西',  'NCG',  '南昌'),
('福州',    'FZS',  '福州'),
('昆明南',  'KMM',  '昆明'),
('哈尔滨西','HBB',  '哈尔滨');

-- ====== 列车 ======
INSERT IGNORE INTO t_train (train_number, train_type, total_seats) VALUES
('G1',   'G', 500),
('G101', 'G', 500),
('G103', 'G', 500),
('G201', 'G', 500),
('G203', 'G', 500),
('G301', 'G', 500),
('D301', 'D', 600),
('D305', 'D', 600),
('K101', 'K', 800),
('K102', 'K', 800),
('Z1',   'Z', 600),
('T109', 'T', 700);

-- ====== 列车时刻表 ======
-- G1: 北京南 → 上海虹桥 (标杆车，只停大站)
INSERT IGNORE INTO t_train_station (train_id, station_id, stop_order, arrival_time, departure_time, distance) VALUES
(1, 1,  1, '07:00', '07:00', 0),      -- 北京南
(1, 4,  2, '08:25', '08:28', 406),     -- 济南西
(1, 5,  3, '10:15', '10:18', 1023),    -- 南京南
(1, 6,  4, '11:30', '11:30', 1318);    -- 上海虹桥

-- G101: 北京南 → 上海虹桥 (多停站)
INSERT IGNORE INTO t_train_station (train_id, station_id, stop_order, arrival_time, departure_time, distance) VALUES
(2, 1,  1, '06:00', '06:00', 0),
(2, 3,  2, '06:30', '06:33', 120),
(2, 4,  3, '07:35', '07:38', 406),
(2, 5,  4, '09:30', '09:33', 1023),
(2, 6,  5, '10:28', '10:28', 1318);

-- G103: 北京南 → 上海虹桥
INSERT IGNORE INTO t_train_station (train_id, station_id, stop_order, arrival_time, departure_time, distance) VALUES
(3, 1,  1, '12:30', '12:30', 0),
(3, 4,  2, '14:00', '14:03', 406),
(3, 5,  3, '15:55', '15:58', 1023),
(3, 6,  4, '17:10', '17:10', 1318);

-- G201: 北京西 → 广州南
INSERT IGNORE INTO t_train_station (train_id, station_id, stop_order, arrival_time, departure_time, distance) VALUES
(4, 2,  1, '08:00', '08:00', 0),
(4, 9,  2, '09:30', '09:35', 693),
(4, 10, 3, '11:00', '11:05', 1229),
(4, 16, 4, '12:12', '12:15', 1591),
(4, 11, 5, '15:00', '15:00', 2298);

-- G203: 北京西 → 广州南
INSERT IGNORE INTO t_train_station (train_id, station_id, stop_order, arrival_time, departure_time, distance) VALUES
(5, 2,  1, '14:00', '14:00', 0),
(5, 9,  2, '15:35', '15:38', 693),
(5, 10, 3, '17:10', '17:15', 1229),
(5, 11, 4, '21:30', '21:30', 2298);

-- G301: 上海虹桥 → 深圳北
INSERT IGNORE INTO t_train_station (train_id, station_id, stop_order, arrival_time, departure_time, distance) VALUES
(6, 6,  1, '07:00', '07:00', 0),
(6, 8,  2, '08:00', '08:03', 159),
(6, 17, 3, '10:30', '10:33', 779),
(6, 11, 4, '13:15', '13:20', 1450),
(6, 12, 5, '14:00', '14:00', 1535);

-- D301: 北京南 → 哈尔滨西
INSERT IGNORE INTO t_train_station (train_id, station_id, stop_order, arrival_time, departure_time, distance) VALUES
(7, 1,  1, '09:00', '09:00', 0),
(7, 3,  2, '09:35', '09:38', 120),
(7, 20, 3, '16:30', '16:30', 1300);

-- D305: 北京南 → 武汉
INSERT IGNORE INTO t_train_station (train_id, station_id, stop_order, arrival_time, departure_time, distance) VALUES
(8, 1,  1, '13:00', '13:00', 0),
(8, 9,  2, '15:00', '15:05', 693),
(8, 10, 3, '17:00', '17:00', 1229);

-- K101: 北京西 → 成都东
INSERT IGNORE INTO t_train_station (train_id, station_id, stop_order, arrival_time, departure_time, distance) VALUES
(9, 2,  1, '16:00', '16:00', 0),
(9, 9,  2, '22:00', '22:10', 693),
(9, 13, 3, '06:00', '06:10', 1200),
(9, 14, 4, '22:00', '22:00', 2043);

-- K102: 成都东 → 北京西
INSERT IGNORE INTO t_train_station (train_id, station_id, stop_order, arrival_time, departure_time, distance) VALUES
(10, 14, 1, '08:00', '08:00', 0),
(10, 13, 2, '23:00', '23:10', 843),
(10, 9,  3, '07:00', '07:10', 1350),
(10, 2,  4, '13:00', '13:00', 2043);

-- Z1: 北京西 → 重庆北
INSERT IGNORE INTO t_train_station (train_id, station_id, stop_order, arrival_time, departure_time, distance) VALUES
(11, 2,  1, '18:00', '18:00', 0),
(11, 9,  2, '22:30', '22:35', 693),
(11, 10, 3, '03:30', '03:35', 1229),
(11, 15, 4, '10:00', '10:00', 1757);

-- T109: 上海 → 北京南
INSERT IGNORE INTO t_train_station (train_id, station_id, stop_order, arrival_time, departure_time, distance) VALUES
(12, 7,  1, '19:30', '19:30', 0),
(12, 5,  2, '22:00', '22:10', 301),
(12, 1,  3, '08:00', '08:00', 1318);

-- ====== 座位库存（未来7天） ======
-- 为每个车次生成未来7天的库存
-- 高铁/动车：商务座、一等座、二等座
-- 快速：硬卧、软卧、硬座、无座

-- G1 未来7天库存
INSERT IGNORE INTO t_seat (train_id, travel_date, seat_type, price, remaining) VALUES
(1, CURRENT_DATE + INTERVAL 0 DAY, '商务座', 1748.0, 20),
(1, CURRENT_DATE + INTERVAL 0 DAY, '一等座', 933.0, 80),
(1, CURRENT_DATE + INTERVAL 0 DAY, '二等座', 553.0, 200),
(1, CURRENT_DATE + INTERVAL 1 DAY, '商务座', 1748.0, 15),
(1, CURRENT_DATE + INTERVAL 1 DAY, '一等座', 933.0, 70),
(1, CURRENT_DATE + INTERVAL 1 DAY, '二等座', 553.0, 180),
(1, CURRENT_DATE + INTERVAL 2 DAY, '商务座', 1748.0, 12),
(1, CURRENT_DATE + INTERVAL 2 DAY, '一等座', 933.0, 50),
(1, CURRENT_DATE + INTERVAL 2 DAY, '二等座', 553.0, 100),
(1, CURRENT_DATE + INTERVAL 3 DAY, '商务座', 1748.0, 10),
(1, CURRENT_DATE + INTERVAL 3 DAY, '一等座', 933.0, 40),
(1, CURRENT_DATE + INTERVAL 3 DAY, '二等座', 553.0, 80),
(1, CURRENT_DATE + INTERVAL 4 DAY, '商务座', 1748.0, 8),
(1, CURRENT_DATE + INTERVAL 4 DAY, '一等座', 933.0, 30),
(1, CURRENT_DATE + INTERVAL 4 DAY, '二等座', 553.0, 50),
(1, CURRENT_DATE + INTERVAL 5 DAY, '商务座', 1748.0, 5),
(1, CURRENT_DATE + INTERVAL 5 DAY, '一等座', 933.0, 20),
(1, CURRENT_DATE + INTERVAL 5 DAY, '二等座', 553.0, 30),
(1, CURRENT_DATE + INTERVAL 6 DAY, '商务座', 1748.0, 3),
(1, CURRENT_DATE + INTERVAL 6 DAY, '一等座', 933.0, 10),
(1, CURRENT_DATE + INTERVAL 6 DAY, '二等座', 553.0, 15);

-- G101 未来7天库存
INSERT IGNORE INTO t_seat (train_id, travel_date, seat_type, price, remaining) VALUES
(2, CURRENT_DATE + INTERVAL 0 DAY, '商务座', 1748.0, 15),
(2, CURRENT_DATE + INTERVAL 0 DAY, '一等座', 933.0, 60),
(2, CURRENT_DATE + INTERVAL 0 DAY, '二等座', 553.0, 150),
(2, CURRENT_DATE + INTERVAL 1 DAY, '商务座', 1748.0, 12),
(2, CURRENT_DATE + INTERVAL 1 DAY, '一等座', 933.0, 50),
(2, CURRENT_DATE + INTERVAL 1 DAY, '二等座', 553.0, 120),
(2, CURRENT_DATE + INTERVAL 2 DAY, '商务座', 1748.0, 10),
(2, CURRENT_DATE + INTERVAL 2 DAY, '一等座', 933.0, 40),
(2, CURRENT_DATE + INTERVAL 2 DAY, '二等座', 553.0, 80),
(2, CURRENT_DATE + INTERVAL 3 DAY, '商务座', 1748.0, 8),
(2, CURRENT_DATE + INTERVAL 3 DAY, '一等座', 933.0, 30),
(2, CURRENT_DATE + INTERVAL 3 DAY, '二等座', 553.0, 50),
(2, CURRENT_DATE + INTERVAL 4 DAY, '商务座', 1748.0, 5),
(2, CURRENT_DATE + INTERVAL 4 DAY, '一等座', 933.0, 20),
(2, CURRENT_DATE + INTERVAL 4 DAY, '二等座', 553.0, 30),
(2, CURRENT_DATE + INTERVAL 5 DAY, '商务座', 1748.0, 2),
(2, CURRENT_DATE + INTERVAL 5 DAY, '一等座', 933.0, 10),
(2, CURRENT_DATE + INTERVAL 5 DAY, '二等座', 553.0, 10),
(2, CURRENT_DATE + INTERVAL 6 DAY, '商务座', 1748.0, 0),
(2, CURRENT_DATE + INTERVAL 6 DAY, '一等座', 933.0, 5),
(2, CURRENT_DATE + INTERVAL 6 DAY, '二等座', 553.0, 0);

-- G103 未来7天库存
INSERT IGNORE INTO t_seat (train_id, travel_date, seat_type, price, remaining) VALUES
(3, CURRENT_DATE + INTERVAL 0 DAY, '商务座', 1748.0, 18),
(3, CURRENT_DATE + INTERVAL 0 DAY, '一等座', 933.0, 70),
(3, CURRENT_DATE + INTERVAL 0 DAY, '二等座', 553.0, 180),
(3, CURRENT_DATE + INTERVAL 1 DAY, '商务座', 1748.0, 15),
(3, CURRENT_DATE + INTERVAL 1 DAY, '一等座', 933.0, 55),
(3, CURRENT_DATE + INTERVAL 1 DAY, '二等座', 553.0, 140),
(3, CURRENT_DATE + INTERVAL 2 DAY, '商务座', 1748.0, 10),
(3, CURRENT_DATE + INTERVAL 2 DAY, '一等座', 933.0, 40),
(3, CURRENT_DATE + INTERVAL 2 DAY, '二等座', 553.0, 90),
(3, CURRENT_DATE + INTERVAL 3 DAY, '商务座', 1748.0, 8),
(3, CURRENT_DATE + INTERVAL 3 DAY, '一等座', 933.0, 30),
(3, CURRENT_DATE + INTERVAL 3 DAY, '二等座', 553.0, 60),
(3, CURRENT_DATE + INTERVAL 4 DAY, '商务座', 1748.0, 5),
(3, CURRENT_DATE + INTERVAL 4 DAY, '一等座', 933.0, 20),
(3, CURRENT_DATE + INTERVAL 4 DAY, '二等座', 553.0, 35),
(3, CURRENT_DATE + INTERVAL 5 DAY, '商务座', 1748.0, 3),
(3, CURRENT_DATE + INTERVAL 5 DAY, '一等座', 933.0, 10),
(3, CURRENT_DATE + INTERVAL 5 DAY, '二等座', 553.0, 20),
(3, CURRENT_DATE + INTERVAL 6 DAY, '商务座', 1748.0, 1),
(3, CURRENT_DATE + INTERVAL 6 DAY, '一等座', 933.0, 8),
(3, CURRENT_DATE + INTERVAL 6 DAY, '二等座', 553.0, 10);

-- G201 未来7天库存
INSERT IGNORE INTO t_seat (train_id, travel_date, seat_type, price, remaining) VALUES
(4, CURRENT_DATE + INTERVAL 0 DAY, '商务座', 2723.0, 15),
(4, CURRENT_DATE + INTERVAL 0 DAY, '一等座', 1450.0, 60),
(4, CURRENT_DATE + INTERVAL 0 DAY, '二等座', 862.0, 200),
(4, CURRENT_DATE + INTERVAL 1 DAY, '商务座', 2723.0, 10),
(4, CURRENT_DATE + INTERVAL 1 DAY, '一等座', 1450.0, 40),
(4, CURRENT_DATE + INTERVAL 1 DAY, '二等座', 862.0, 150),
(4, CURRENT_DATE + INTERVAL 2 DAY, '商务座', 2723.0, 8),
(4, CURRENT_DATE + INTERVAL 2 DAY, '一等座', 1450.0, 30),
(4, CURRENT_DATE + INTERVAL 2 DAY, '二等座', 862.0, 100),
(4, CURRENT_DATE + INTERVAL 3 DAY, '商务座', 2723.0, 5),
(4, CURRENT_DATE + INTERVAL 3 DAY, '一等座', 1450.0, 20),
(4, CURRENT_DATE + INTERVAL 3 DAY, '二等座', 862.0, 60),
(4, CURRENT_DATE + INTERVAL 4 DAY, '商务座', 2723.0, 3),
(4, CURRENT_DATE + INTERVAL 4 DAY, '一等座', 1450.0, 15),
(4, CURRENT_DATE + INTERVAL 4 DAY, '二等座', 862.0, 40),
(4, CURRENT_DATE + INTERVAL 5 DAY, '商务座', 2723.0, 2),
(4, CURRENT_DATE + INTERVAL 5 DAY, '一等座', 1450.0, 10),
(4, CURRENT_DATE + INTERVAL 5 DAY, '二等座', 862.0, 20),
(4, CURRENT_DATE + INTERVAL 6 DAY, '商务座', 2723.0, 1),
(4, CURRENT_DATE + INTERVAL 6 DAY, '一等座', 1450.0, 5),
(4, CURRENT_DATE + INTERVAL 6 DAY, '二等座', 862.0, 10);

-- G203 未来7天库存
INSERT IGNORE INTO t_seat (train_id, travel_date, seat_type, price, remaining) VALUES
(5, CURRENT_DATE + INTERVAL 0 DAY, '商务座', 2723.0, 12),
(5, CURRENT_DATE + INTERVAL 0 DAY, '一等座', 1450.0, 50),
(5, CURRENT_DATE + INTERVAL 0 DAY, '二等座', 862.0, 180),
(5, CURRENT_DATE + INTERVAL 1 DAY, '商务座', 2723.0, 10),
(5, CURRENT_DATE + INTERVAL 1 DAY, '一等座', 1450.0, 35),
(5, CURRENT_DATE + INTERVAL 1 DAY, '二等座', 862.0, 130),
(5, CURRENT_DATE + INTERVAL 2 DAY, '商务座', 2723.0, 8),
(5, CURRENT_DATE + INTERVAL 2 DAY, '一等座', 1450.0, 25),
(5, CURRENT_DATE + INTERVAL 2 DAY, '二等座', 862.0, 85),
(5, CURRENT_DATE + INTERVAL 3 DAY, '商务座', 2723.0, 5),
(5, CURRENT_DATE + INTERVAL 3 DAY, '一等座', 1450.0, 15),
(5, CURRENT_DATE + INTERVAL 3 DAY, '二等座', 862.0, 50),
(5, CURRENT_DATE + INTERVAL 4 DAY, '商务座', 2723.0, 3),
(5, CURRENT_DATE + INTERVAL 4 DAY, '一等座', 1450.0, 10),
(5, CURRENT_DATE + INTERVAL 4 DAY, '二等座', 862.0, 30),
(5, CURRENT_DATE + INTERVAL 5 DAY, '商务座', 2723.0, 2),
(5, CURRENT_DATE + INTERVAL 5 DAY, '一等座', 1450.0, 8),
(5, CURRENT_DATE + INTERVAL 5 DAY, '二等座', 862.0, 18),
(5, CURRENT_DATE + INTERVAL 6 DAY, '商务座', 2723.0, 0),
(5, CURRENT_DATE + INTERVAL 6 DAY, '一等座', 1450.0, 5),
(5, CURRENT_DATE + INTERVAL 6 DAY, '二等座', 862.0, 8);

-- G301 未来7天库存
INSERT IGNORE INTO t_seat (train_id, travel_date, seat_type, price, remaining) VALUES
(6, CURRENT_DATE + INTERVAL 0 DAY, '商务座', 1840.0, 15),
(6, CURRENT_DATE + INTERVAL 0 DAY, '一等座', 980.0, 60),
(6, CURRENT_DATE + INTERVAL 0 DAY, '二等座', 584.0, 200),
(6, CURRENT_DATE + INTERVAL 1 DAY, '商务座', 1840.0, 12),
(6, CURRENT_DATE + INTERVAL 1 DAY, '一等座', 980.0, 45),
(6, CURRENT_DATE + INTERVAL 1 DAY, '二等座', 584.0, 160),
(6, CURRENT_DATE + INTERVAL 2 DAY, '商务座', 1840.0, 10),
(6, CURRENT_DATE + INTERVAL 2 DAY, '一等座', 980.0, 35),
(6, CURRENT_DATE + INTERVAL 2 DAY, '二等座', 584.0, 120),
(6, CURRENT_DATE + INTERVAL 3 DAY, '商务座', 1840.0, 5),
(6, CURRENT_DATE + INTERVAL 3 DAY, '一等座', 980.0, 20),
(6, CURRENT_DATE + INTERVAL 3 DAY, '二等座', 584.0, 70),
(6, CURRENT_DATE + INTERVAL 4 DAY, '商务座', 1840.0, 3),
(6, CURRENT_DATE + INTERVAL 4 DAY, '一等座', 980.0, 15),
(6, CURRENT_DATE + INTERVAL 4 DAY, '二等座', 584.0, 40),
(6, CURRENT_DATE + INTERVAL 5 DAY, '商务座', 1840.0, 1),
(6, CURRENT_DATE + INTERVAL 5 DAY, '一等座', 980.0, 8),
(6, CURRENT_DATE + INTERVAL 5 DAY, '二等座', 584.0, 20),
(6, CURRENT_DATE + INTERVAL 6 DAY, '商务座', 1840.0, 0),
(6, CURRENT_DATE + INTERVAL 6 DAY, '一等座', 980.0, 3),
(6, CURRENT_DATE + INTERVAL 6 DAY, '二等座', 584.0, 8);

-- D301 未来7天库存
INSERT IGNORE INTO t_seat (train_id, travel_date, seat_type, price, remaining) VALUES
(7, CURRENT_DATE + INTERVAL 0 DAY, '商务座', 980.0, 15),
(7, CURRENT_DATE + INTERVAL 0 DAY, '一等座', 520.0, 60),
(7, CURRENT_DATE + INTERVAL 0 DAY, '二等座', 313.0, 250),
(7, CURRENT_DATE + INTERVAL 1 DAY, '商务座', 980.0, 10),
(7, CURRENT_DATE + INTERVAL 1 DAY, '一等座', 520.0, 45),
(7, CURRENT_DATE + INTERVAL 1 DAY, '二等座', 313.0, 200),
(7, CURRENT_DATE + INTERVAL 2 DAY, '商务座', 980.0, 8),
(7, CURRENT_DATE + INTERVAL 2 DAY, '一等座', 520.0, 30),
(7, CURRENT_DATE + INTERVAL 2 DAY, '二等座', 313.0, 150),
(7, CURRENT_DATE + INTERVAL 3 DAY, '商务座', 980.0, 5),
(7, CURRENT_DATE + INTERVAL 3 DAY, '一等座', 520.0, 20),
(7, CURRENT_DATE + INTERVAL 3 DAY, '二等座', 313.0, 100),
(7, CURRENT_DATE + INTERVAL 4 DAY, '商务座', 980.0, 3),
(7, CURRENT_DATE + INTERVAL 4 DAY, '一等座', 520.0, 10),
(7, CURRENT_DATE + INTERVAL 4 DAY, '二等座', 313.0, 50),
(7, CURRENT_DATE + INTERVAL 5 DAY, '商务座', 980.0, 1),
(7, CURRENT_DATE + INTERVAL 5 DAY, '一等座', 520.0, 5),
(7, CURRENT_DATE + INTERVAL 5 DAY, '二等座', 313.0, 20),
(7, CURRENT_DATE + INTERVAL 6 DAY, '商务座', 980.0, 0),
(7, CURRENT_DATE + INTERVAL 6 DAY, '一等座', 520.0, 2),
(7, CURRENT_DATE + INTERVAL 6 DAY, '二等座', 313.0, 10);

-- D305 未来7天库存
INSERT IGNORE INTO t_seat (train_id, travel_date, seat_type, price, remaining) VALUES
(8, CURRENT_DATE + INTERVAL 0 DAY, '商务座', 950.0, 15),
(8, CURRENT_DATE + INTERVAL 0 DAY, '一等座', 505.0, 60),
(8, CURRENT_DATE + INTERVAL 0 DAY, '二等座', 300.0, 220),
(8, CURRENT_DATE + INTERVAL 1 DAY, '商务座', 950.0, 10),
(8, CURRENT_DATE + INTERVAL 1 DAY, '一等座', 505.0, 40),
(8, CURRENT_DATE + INTERVAL 1 DAY, '二等座', 300.0, 180),
(8, CURRENT_DATE + INTERVAL 2 DAY, '商务座', 950.0, 8),
(8, CURRENT_DATE + INTERVAL 2 DAY, '一等座', 505.0, 30),
(8, CURRENT_DATE + INTERVAL 2 DAY, '二等座', 300.0, 120),
(8, CURRENT_DATE + INTERVAL 3 DAY, '商务座', 950.0, 5),
(8, CURRENT_DATE + INTERVAL 3 DAY, '一等座', 505.0, 20),
(8, CURRENT_DATE + INTERVAL 3 DAY, '二等座', 300.0, 80),
(8, CURRENT_DATE + INTERVAL 4 DAY, '商务座', 950.0, 3),
(8, CURRENT_DATE + INTERVAL 4 DAY, '一等座', 505.0, 10),
(8, CURRENT_DATE + INTERVAL 4 DAY, '二等座', 300.0, 40),
(8, CURRENT_DATE + INTERVAL 5 DAY, '商务座', 950.0, 1),
(8, CURRENT_DATE + INTERVAL 5 DAY, '一等座', 505.0, 5),
(8, CURRENT_DATE + INTERVAL 5 DAY, '二等座', 300.0, 15),
(8, CURRENT_DATE + INTERVAL 6 DAY, '商务座', 950.0, 0),
(8, CURRENT_DATE + INTERVAL 6 DAY, '一等座', 505.0, 2),
(8, CURRENT_DATE + INTERVAL 6 DAY, '二等座', 300.0, 8);

-- K101 未来7天库存
INSERT IGNORE INTO t_seat (train_id, travel_date, seat_type, price, remaining) VALUES
(9, CURRENT_DATE + INTERVAL 0 DAY, '软卧', 598.0, 36),
(9, CURRENT_DATE + INTERVAL 0 DAY, '硬卧', 380.0, 200),
(9, CURRENT_DATE + INTERVAL 0 DAY, '硬座', 224.0, 400),
(9, CURRENT_DATE + INTERVAL 0 DAY, '无座', 224.0, 100),
(9, CURRENT_DATE + INTERVAL 1 DAY, '软卧', 598.0, 20),
(9, CURRENT_DATE + INTERVAL 1 DAY, '硬卧', 380.0, 150),
(9, CURRENT_DATE + INTERVAL 1 DAY, '硬座', 224.0, 300),
(9, CURRENT_DATE + INTERVAL 1 DAY, '无座', 224.0, 100),
(9, CURRENT_DATE + INTERVAL 2 DAY, '软卧', 598.0, 15),
(9, CURRENT_DATE + INTERVAL 2 DAY, '硬卧', 380.0, 100),
(9, CURRENT_DATE + INTERVAL 2 DAY, '硬座', 224.0, 200),
(9, CURRENT_DATE + INTERVAL 2 DAY, '无座', 224.0, 100),
(9, CURRENT_DATE + INTERVAL 3 DAY, '软卧', 598.0, 10),
(9, CURRENT_DATE + INTERVAL 3 DAY, '硬卧', 380.0, 80),
(9, CURRENT_DATE + INTERVAL 3 DAY, '硬座', 224.0, 150),
(9, CURRENT_DATE + INTERVAL 3 DAY, '无座', 224.0, 100),
(9, CURRENT_DATE + INTERVAL 4 DAY, '软卧', 598.0, 5),
(9, CURRENT_DATE + INTERVAL 4 DAY, '硬卧', 380.0, 50),
(9, CURRENT_DATE + INTERVAL 4 DAY, '硬座', 224.0, 100),
(9, CURRENT_DATE + INTERVAL 4 DAY, '无座', 224.0, 100),
(9, CURRENT_DATE + INTERVAL 5 DAY, '软卧', 598.0, 0),
(9, CURRENT_DATE + INTERVAL 5 DAY, '硬卧', 380.0, 20),
(9, CURRENT_DATE + INTERVAL 5 DAY, '硬座', 224.0, 50),
(9, CURRENT_DATE + INTERVAL 5 DAY, '无座', 224.0, 100),
(9, CURRENT_DATE + INTERVAL 6 DAY, '软卧', 598.0, 0),
(9, CURRENT_DATE + INTERVAL 6 DAY, '硬卧', 380.0, 10),
(9, CURRENT_DATE + INTERVAL 6 DAY, '硬座', 224.0, 30),
(9, CURRENT_DATE + INTERVAL 6 DAY, '无座', 224.0, 100);

-- K102 未来7天库存
INSERT IGNORE INTO t_seat (train_id, travel_date, seat_type, price, remaining) VALUES
(10, CURRENT_DATE + INTERVAL 0 DAY, '软卧', 598.0, 30),
(10, CURRENT_DATE + INTERVAL 0 DAY, '硬卧', 380.0, 180),
(10, CURRENT_DATE + INTERVAL 0 DAY, '硬座', 224.0, 350),
(10, CURRENT_DATE + INTERVAL 0 DAY, '无座', 224.0, 100),
(10, CURRENT_DATE + INTERVAL 1 DAY, '软卧', 598.0, 20),
(10, CURRENT_DATE + INTERVAL 1 DAY, '硬卧', 380.0, 130),
(10, CURRENT_DATE + INTERVAL 1 DAY, '硬座', 224.0, 250),
(10, CURRENT_DATE + INTERVAL 1 DAY, '无座', 224.0, 100),
(10, CURRENT_DATE + INTERVAL 2 DAY, '软卧', 598.0, 12),
(10, CURRENT_DATE + INTERVAL 2 DAY, '硬卧', 380.0, 90),
(10, CURRENT_DATE + INTERVAL 2 DAY, '硬座', 224.0, 180),
(10, CURRENT_DATE + INTERVAL 2 DAY, '无座', 224.0, 100),
(10, CURRENT_DATE + INTERVAL 3 DAY, '软卧', 598.0, 8),
(10, CURRENT_DATE + INTERVAL 3 DAY, '硬卧', 380.0, 60),
(10, CURRENT_DATE + INTERVAL 3 DAY, '硬座', 224.0, 120),
(10, CURRENT_DATE + INTERVAL 3 DAY, '无座', 224.0, 100),
(10, CURRENT_DATE + INTERVAL 4 DAY, '软卧', 598.0, 4),
(10, CURRENT_DATE + INTERVAL 4 DAY, '硬卧', 380.0, 40),
(10, CURRENT_DATE + INTERVAL 4 DAY, '硬座', 224.0, 80),
(10, CURRENT_DATE + INTERVAL 4 DAY, '无座', 224.0, 100),
(10, CURRENT_DATE + INTERVAL 5 DAY, '软卧', 598.0, 0),
(10, CURRENT_DATE + INTERVAL 5 DAY, '硬卧', 380.0, 15),
(10, CURRENT_DATE + INTERVAL 5 DAY, '硬座', 224.0, 40),
(10, CURRENT_DATE + INTERVAL 5 DAY, '无座', 224.0, 100),
(10, CURRENT_DATE + INTERVAL 6 DAY, '软卧', 598.0, 0),
(10, CURRENT_DATE + INTERVAL 6 DAY, '硬卧', 380.0, 5),
(10, CURRENT_DATE + INTERVAL 6 DAY, '硬座', 224.0, 20),
(10, CURRENT_DATE + INTERVAL 6 DAY, '无座', 224.0, 100);

-- Z1 未来7天库存
INSERT IGNORE INTO t_seat (train_id, travel_date, seat_type, price, remaining) VALUES
(11, CURRENT_DATE + INTERVAL 0 DAY, '软卧', 636.0, 36),
(11, CURRENT_DATE + INTERVAL 0 DAY, '硬卧', 400.0, 200),
(11, CURRENT_DATE + INTERVAL 0 DAY, '硬座', 236.0, 300),
(11, CURRENT_DATE + INTERVAL 1 DAY, '软卧', 636.0, 20),
(11, CURRENT_DATE + INTERVAL 1 DAY, '硬卧', 400.0, 150),
(11, CURRENT_DATE + INTERVAL 1 DAY, '硬座', 236.0, 200),
(11, CURRENT_DATE + INTERVAL 2 DAY, '软卧', 636.0, 15),
(11, CURRENT_DATE + INTERVAL 2 DAY, '硬卧', 400.0, 100),
(11, CURRENT_DATE + INTERVAL 2 DAY, '硬座', 236.0, 150),
(11, CURRENT_DATE + INTERVAL 3 DAY, '软卧', 636.0, 10),
(11, CURRENT_DATE + INTERVAL 3 DAY, '硬卧', 400.0, 70),
(11, CURRENT_DATE + INTERVAL 3 DAY, '硬座', 236.0, 100),
(11, CURRENT_DATE + INTERVAL 4 DAY, '软卧', 636.0, 5),
(11, CURRENT_DATE + INTERVAL 4 DAY, '硬卧', 400.0, 40),
(11, CURRENT_DATE + INTERVAL 4 DAY, '硬座', 236.0, 60),
(11, CURRENT_DATE + INTERVAL 5 DAY, '软卧', 636.0, 2),
(11, CURRENT_DATE + INTERVAL 5 DAY, '硬卧', 400.0, 15),
(11, CURRENT_DATE + INTERVAL 5 DAY, '硬座', 236.0, 30),
(11, CURRENT_DATE + INTERVAL 6 DAY, '软卧', 636.0, 0),
(11, CURRENT_DATE + INTERVAL 6 DAY, '硬卧', 400.0, 5),
(11, CURRENT_DATE + INTERVAL 6 DAY, '硬座', 236.0, 10);

-- T109 未来7天库存
INSERT IGNORE INTO t_seat (train_id, travel_date, seat_type, price, remaining) VALUES
(12, CURRENT_DATE + INTERVAL 0 DAY, '软卧', 498.0, 36),
(12, CURRENT_DATE + INTERVAL 0 DAY, '硬卧', 310.0, 200),
(12, CURRENT_DATE + INTERVAL 0 DAY, '硬座', 177.0, 350),
(12, CURRENT_DATE + INTERVAL 0 DAY, '无座', 177.0, 100),
(12, CURRENT_DATE + INTERVAL 1 DAY, '软卧', 498.0, 20),
(12, CURRENT_DATE + INTERVAL 1 DAY, '硬卧', 310.0, 150),
(12, CURRENT_DATE + INTERVAL 1 DAY, '硬座', 177.0, 250),
(12, CURRENT_DATE + INTERVAL 1 DAY, '无座', 177.0, 100),
(12, CURRENT_DATE + INTERVAL 2 DAY, '软卧', 498.0, 15),
(12, CURRENT_DATE + INTERVAL 2 DAY, '硬卧', 310.0, 100),
(12, CURRENT_DATE + INTERVAL 2 DAY, '硬座', 177.0, 180),
(12, CURRENT_DATE + INTERVAL 2 DAY, '无座', 177.0, 100),
(12, CURRENT_DATE + INTERVAL 3 DAY, '软卧', 498.0, 10),
(12, CURRENT_DATE + INTERVAL 3 DAY, '硬卧', 310.0, 70),
(12, CURRENT_DATE + INTERVAL 3 DAY, '硬座', 177.0, 120),
(12, CURRENT_DATE + INTERVAL 3 DAY, '无座', 177.0, 100),
(12, CURRENT_DATE + INTERVAL 4 DAY, '软卧', 498.0, 5),
(12, CURRENT_DATE + INTERVAL 4 DAY, '硬卧', 310.0, 40),
(12, CURRENT_DATE + INTERVAL 4 DAY, '硬座', 177.0, 80),
(12, CURRENT_DATE + INTERVAL 4 DAY, '无座', 177.0, 100),
(12, CURRENT_DATE + INTERVAL 5 DAY, '软卧', 498.0, 1),
(12, CURRENT_DATE + INTERVAL 5 DAY, '硬卧', 310.0, 15),
(12, CURRENT_DATE + INTERVAL 5 DAY, '硬座', 177.0, 40),
(12, CURRENT_DATE + INTERVAL 5 DAY, '无座', 177.0, 100),
(12, CURRENT_DATE + INTERVAL 6 DAY, '软卧', 498.0, 0),
(12, CURRENT_DATE + INTERVAL 6 DAY, '硬卧', 310.0, 5),
(12, CURRENT_DATE + INTERVAL 6 DAY, '硬座', 177.0, 15),
(12, CURRENT_DATE + INTERVAL 6 DAY, '无座', 177.0, 100);
