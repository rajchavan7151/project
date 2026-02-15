const pool = require("../config/db");
const xlsx = require("xlsx");

// POST /api/upload/excel
exports.uploadExcel = async (req, res) => {
  if (!req.file)
    return res.status(400).json({ error: "No file uploaded" });

  try {
    const workbook  = xlsx.read(req.file.buffer, { type: "buffer" });
    const sheet     = workbook.Sheets[workbook.SheetNames[0]];
    const rows      = xlsx.utils.sheet_to_json(sheet);

    let inserted = 0, updated = 0;
    const errors = [];

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const { part_number, name, current_stock, monthly_required } = row;

      if (!part_number || !name || current_stock == null) {
        errors.push({ row: i + 2, reason: "Missing part_number, name, or current_stock" });
        continue;
      }

      // Upsert — insert new or update existing
      const existing = await pool.query(
        "SELECT id FROM components WHERE part_number = $1", [String(part_number)]
      );

      if (existing.rows.length > 0) {
        await pool.query(
          `UPDATE components
           SET current_stock = $1, monthly_required = $2, name = $3
           WHERE part_number = $4`,
          [Number(current_stock), Number(monthly_required) || 0, String(name), String(part_number)]
        );
        updated++;
      } else {
        await pool.query(
          `INSERT INTO components (part_number, name, current_stock, monthly_required)
           VALUES ($1, $2, $3, $4)`,
          [String(part_number), String(name), Number(current_stock), Number(monthly_required) || 0]
        );
        inserted++;
      }
    }

    res.json({
      message: `Upload complete`,
      inserted,
      updated,
      errors,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};