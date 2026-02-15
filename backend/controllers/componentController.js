const pool = require("../config/db");

// GET /api/components — all components with stock status
exports.getAllComponents = async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT * FROM components ORDER BY name ASC"
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// GET /api/components/low-stock — below 20% threshold
exports.getLowStock = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT * FROM components
      WHERE monthly_required > 0
        AND current_stock <= (monthly_required * 0.20)
      ORDER BY (current_stock::float / monthly_required) ASC
    `);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// GET /api/components/analytics — dashboard summary
exports.getAnalytics = async (req, res) => {
  try {
    const total = await pool.query("SELECT COUNT(*) FROM components");

    const lowStock = await pool.query(`
      SELECT COUNT(*) FROM components
      WHERE monthly_required > 0
        AND current_stock <= (monthly_required * 0.20)
    `);

    const critical = await pool.query(`
      SELECT COUNT(*) FROM components
      WHERE monthly_required > 0
        AND current_stock <= (monthly_required * 0.10)
    `);

    const orders = await pool.query("SELECT COUNT(*) FROM production_orders");

    const topConsumed = await pool.query(`
      SELECT c.name,
             SUM(pb.quantity_per_unit * po.quantity) AS consumed
      FROM production_orders po
      JOIN pcb_bom pb ON pb.pcb_id = po.pcb_id
      JOIN components c ON c.id = pb.component_id
      GROUP BY c.name
      ORDER BY consumed DESC
      LIMIT 6
    `);

    res.json({
      totalComponents:  parseInt(total.rows[0].count),
      lowStockCount:    parseInt(lowStock.rows[0].count),
      criticalCount:    parseInt(critical.rows[0].count),
      totalOrders:      parseInt(orders.rows[0].count),
      topConsumed:      topConsumed.rows,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};