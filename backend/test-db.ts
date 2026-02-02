import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

console.log("Testing DB connection...");
console.log("DATABASE_URL:", process.env.DATABASE_URL ? "Found (hidden)" : "Missing");

const connectionString = process.env.DATABASE_URL?.replace('localhost', '127.0.0.1');
console.log("Using connection string with 127.0.0.1");

const pool = new pg.Pool({
  connectionString,
  ssl: false
});

pool.connect()
  .then(client => {
    console.log("Successfully connected to the database!");
    return client.query('SELECT NOW()')
      .then(res => {
        console.log("Current DB Time:", res.rows[0]);
        client.release();
        pool.end();
      })
      .catch(e => {
        console.error("Query error", e);
        client.release();
        pool.end();
      });
  })
  .catch(err => {
    console.error("Connection error:", err);
    pool.end();
  });
