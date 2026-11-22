import sqlite3 from "sqlite3";

const db = new sqlite3.Database("./data/supplier-b.sqlite");

db.run("DELETE FROM orders", function (err) {
  if (err) {
    console.error(err.message);
  } else {
    console.log(`Deleted ${this.changes} orders`);
  }

  db.close();
});