import express from "express";
import mysql from "mysql2/promise";

const app = express();
const db = await mysql.createPool({ host:"localhost", user:"achal", password:"achal", database:"mobilefinder", waitForConnections:true, connectionLimit:10 });

app.get("/", (req, res) => {
  res.send("✅ Server is running! Try /mobiles endpoint.");
});


app.get("/mobiles", async (req, res) => {
  const { price, processor, camera, battery, sort="relevance" } = req.query;
  let sql = "SELECT *, " +
            "(COALESCE(rating,0)*1.0 + COALESCE(CameraMP,0)/100 + COALESCE(EstimatedBatteryLife,0)/10000 - COALESCE(price,0)/100000) AS relevance_score " +
            "FROM mobiles2025 WHERE 1=1";
  const vals = [];

  if (price)   { sql += " AND price <= ?"; vals.push(+price); }
  if (camera)  { sql += " AND CameraMP >= ?"; vals.push(+camera); }
  if (battery) { sql += " AND EstimatedBatteryLife >= ?"; vals.push(+battery); }
  if (processor){
    sql += " AND (processor LIKE ? OR MATCH(brand,model,processor) AGAINST(? IN NATURAL LANGUAGE MODE))";
    vals.push(`%${processor}%`, processor);
  }

  const order = sort === "price_asc" ? "price ASC"
              : sort === "price_desc" ? "price DESC"
              : "relevance_score DESC";
  sql += ` ORDER BY ${order} LIMIT 50`;

  const [rows] = await db.execute(sql, vals);
  res.json(rows);
});

app.listen(3000, () => console.log("http://localhost:3000"));
