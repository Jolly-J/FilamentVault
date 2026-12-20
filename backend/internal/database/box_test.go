// Package database 提供耗材库功能。
// 文件职责：验证 v2 旧配件库升级时备份可读且旧库存和采购不变。
// 所属模块：backend/internal/database
// 依赖边界：仅验证临时 SQLite 文件。
package database

import (
	"database/sql"
	"path/filepath"
	"testing"
)

// TestUpgradeAccessoryV2 确认升级保留原数据并只生成一次备份。
func TestUpgradeAccessoryV2(t *testing.T) {
	path := filepath.Join(t.TempDir(), "v2.db")
	db, e := OpenSQLite(path)
	if e != nil {
		t.Fatal(e)
	}
	defer db.Close()
	if e = Migrate(db); e != nil {
		t.Fatal(e)
	}
	// 在临时库中还原 v2 的表结构，写入已有批次，再模拟首次升级。
	_, e = db.Exec(`DROP TABLE accessory_boxes;
 UPDATE app_settings SET value='2' WHERE key='schema_version';
 INSERT INTO accessory_items (id,category,name,quantity) VALUES (7,'磁铁','圆形磁铁',25);
 INSERT INTO accessory_batches (item_id,quantity,total_price) VALUES(7,50,19.90);`)
	if e != nil {
		t.Fatal(e)
	}
	for range 2 {
		if e = Migrate(db); e != nil {
			t.Fatal(e)
		}
	}
	paths, e := filepath.Glob(path + ".bak-v2-*")
	if e != nil || len(paths) != 1 {
		t.Fatal("升级备份次数错误", paths, e)
	}
	bak, e := OpenSQLite(paths[0])
	if e != nil {
		t.Fatal(e)
	}
	defer bak.Close()
	for _, conn := range []*sql.DB{db, bak} {
		var qty int
		var price float64
		e = conn.QueryRow(`SELECT i.quantity,b.total_price FROM accessory_items i JOIN accessory_batches b ON b.item_id=i.id WHERE i.id=7`).Scan(&qty, &price)
		if e != nil || qty != 25 || price != 19.9 {
			t.Fatal(qty, price, e)
		}
	}
}
