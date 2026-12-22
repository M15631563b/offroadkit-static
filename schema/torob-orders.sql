CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  purchase_timestamp TEXT NOT NULL,
  last_updated_timestamp TEXT NOT NULL,
  torob_clid TEXT,
  status TEXT NOT NULL CHECK (status IN ('pending', 'completed', 'cancelled')),
  phone_number TEXT NOT NULL,
  order_value INTEGER NOT NULL,
  products_json TEXT NOT NULL,
  customer_json TEXT NOT NULL,
  items_json TEXT NOT NULL,
  payment_id TEXT,
  transaction_id TEXT
);
CREATE INDEX IF NOT EXISTS idx_orders_torob_timestamp
  ON orders (torob_clid, purchase_timestamp, status);
CREATE UNIQUE INDEX IF NOT EXISTS idx_orders_payment_id
  ON orders (payment_id) WHERE payment_id IS NOT NULL;
