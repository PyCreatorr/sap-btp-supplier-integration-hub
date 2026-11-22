CREATE TABLE IF NOT EXISTS orders (
  id BIGSERIAL PRIMARY KEY,
  order_number VARCHAR(40) NOT NULL UNIQUE,
  product VARCHAR(40) NOT NULL,
  amount INTEGER NOT NULL CHECK (amount > 0),
  status VARCHAR(20) NOT NULL DEFAULT 'ACCEPTED',
  requested_delivery_date DATE,
  confirmed_delivery_date DATE NOT NULL,
  received_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
