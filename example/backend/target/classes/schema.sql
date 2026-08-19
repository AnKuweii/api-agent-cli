-- =======================================
-- 仿12306火车票系统 - MySQL 表结构
-- =======================================

CREATE TABLE IF NOT EXISTS t_user (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    real_name VARCHAR(20),
    id_card VARCHAR(18) UNIQUE,
    phone VARCHAR(20),
    role VARCHAR(20) NOT NULL DEFAULT 'USER'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS t_train (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    train_number VARCHAR(20) NOT NULL UNIQUE,
    train_type VARCHAR(10) NOT NULL,
    total_seats INT NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS t_station (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(50) NOT NULL UNIQUE,
    code VARCHAR(10) NOT NULL UNIQUE,
    city VARCHAR(50)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS t_train_station (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    train_id BIGINT NOT NULL,
    station_id BIGINT NOT NULL,
    stop_order INT NOT NULL,
    arrival_time TIME NOT NULL,
    departure_time TIME NOT NULL,
    distance INT,
    UNIQUE KEY uk_train_station (train_id, station_id),
    CONSTRAINT fk_ts_train FOREIGN KEY (train_id) REFERENCES t_train(id),
    CONSTRAINT fk_ts_station FOREIGN KEY (station_id) REFERENCES t_station(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS t_seat (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    train_id BIGINT NOT NULL,
    travel_date DATE NOT NULL,
    seat_type VARCHAR(20) NOT NULL,
    price DECIMAL(10, 2) NOT NULL,
    remaining INT NOT NULL,
    UNIQUE KEY uk_train_date_type (train_id, travel_date, seat_type),
    CONSTRAINT fk_seat_train FOREIGN KEY (train_id) REFERENCES t_train(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS t_order (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    order_number VARCHAR(32) NOT NULL UNIQUE,
    user_id BIGINT NOT NULL,
    train_id BIGINT NOT NULL,
    from_station_id BIGINT NOT NULL,
    to_station_id BIGINT NOT NULL,
    travel_date DATE NOT NULL,
    departure_time VARCHAR(10) NOT NULL,
    arrival_time VARCHAR(10) NOT NULL,
    seat_type VARCHAR(20) NOT NULL,
    price DECIMAL(10, 2) NOT NULL,
    passenger_name VARCHAR(50) NOT NULL,
    id_card VARCHAR(18) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'PAID',
    create_time DATETIME NOT NULL,
    CONSTRAINT fk_order_user FOREIGN KEY (user_id) REFERENCES t_user(id),
    CONSTRAINT fk_order_train FOREIGN KEY (train_id) REFERENCES t_train(id),
    CONSTRAINT fk_order_from_station FOREIGN KEY (from_station_id) REFERENCES t_station(id),
    CONSTRAINT fk_order_to_station FOREIGN KEY (to_station_id) REFERENCES t_station(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
