const pool = require("../config/db");

// GET /api/production/pcbs — all PCB models
exports.getAllPCBs = async (req, res) => {
  try {
    const result = await pool.query("SELECT * FROM pcbs ORDER BY name ASC");
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// GET /api/production/pcbs/:id/bom — bill of materials for a PCB
exports.getBOM = async (req, res) => {
  const { id } = req.params;
  try {
    const result = await pool.query(`
      SELECT pb.quantity_per_unit,
             c.id AS component_id,
             c.name AS component_name,
             c.current_stock
      FROM pcb_bom pb
      JOIN components c ON c.id = pb.component_id
      WHERE pb.pcb_id = $1
    `, [id]);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// POST /api/production/produce — produce X units, deduct stock
exports.produce = async (req, res) => {
  const { pcbId, quantity } = req.body;
  if (!pcbId || !quantity || quantity < 1)
    return res.status(400).json({ error: "pcbId and quantity required" });

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    // Get BOM
    const bomResult = await client.query(`
      SELECT pb.quantity_per_unit,
             c.id AS component_id,
             c.name,
             c.current_stock
      FROM pcb_bom pb
      JOIN components c ON c.id = pb.component_id
      WHERE pb.pcb_id = $1
    `, [pcbId]);

    const bom = bomResult.rows;
    if (bom.length === 0)
      return res.status(400).json({ error: "No BOM found for this PCB" });

    // ✅ Check ALL components BEFORE deducting anything
    const insufficient = [];
    for (const item of bom) {
      const needed = item.quantity_per_unit * quantity;
      if (item.current_stock < needed) {
        insufficient.push({
          name:      item.name,
          required:  needed,
          available: item.current_stock,
        });
      }
    }

    if (insufficient.length > 0) {
      await client.query("ROLLBACK");
      return res.status(400).json({
        error: "Insufficient stock",
        insufficientComponents: insufficient,
      });
    }

    // ✅ All good — deduct stock
    const deducted = [];
    for (const item of bom) {
      const needed = item.quantity_per_unit * quantity;
      await client.query(
        "UPDATE components SET current_stock = current_stock - $1 WHERE id = $2",
        [needed, item.component_id]
      );
      deducted.push({ name: item.name, quantity: needed });
    }

    // Log the order
    await client.query(
      "INSERT INTO production_orders (pcb_id, quantity, status) VALUES ($1, $2, 'completed')",
      [pcbId, quantity]
    );

    await client.query("COMMIT");
    res.json({
      message:  `Successfully produced ${quantity} unit(s)`,
      deducted,
    });
  } catch (err) {
    await client.query("ROLLBACK");
    res.status(500).json({ error: err.message });
  } finally {
    client.release();
  }
};