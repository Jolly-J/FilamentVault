// Package database 验证库存流水迁移。
// 文件职责：检查 v3 真实表结构升级、备份、幂等及原有配件和整盒数据。
// 所属模块：backend/internal/database
// 依赖边界：只创建临时测试库。
package database

import (
	"path/filepath"
	"testing"
)

// TestEventsUpgrade 保证升级前已有的库存不会被错误地补记为领用。
func TestEventsUpgrade(t *testing.T) {
	path := filepath.Join(t.TempDir(), "old.db")
	db, err := OpenSQLite(path)
	if err != nil {
		t.Fatal(err)
	}
	defer db.Close()
	if err = Migrate(db); err != nil {
		t.Fatal(err)
	}
	_, err = db.Exec(`DROP TRIGGER invalidate_accessory_undo;
 DROP TRIGGER remove_accessory_undo;
 DROP TABLE accessory_events;
 UPDATE app_settings SET value='3' WHERE key='schema_version';
 INSERT INTO accessory_items(category,name,quantity) VALUES('紧固件','螺丝',13);
 INSERT INTO accessory_boxes(request_id,revision,receipt,priced) VALUES('sample','1','{}',0);`)
	if err != nil {
		t.Fatal(err)
	}
	for range 2 {
		if err = Migrate(db); err != nil {
			t.Fatal(err)
		}
	}
	backups, err := filepath.Glob(path + ".bak-v3-*")
	if err != nil || len(backups) != 1 {
		t.Fatal(backups, err)
	}
	backup, err := OpenSQLite(backups[0])
	if err != nil {
		t.Fatal(err)
	}
	defer backup.Close()
	var v, n, q, b int
	if err = backup.QueryRow("select value, (select count(*) from sqlite_master where name='accessory_events') from app_settings where key='schema_version'").Scan(&v, &n); err != nil || v != 3 || n != 0 {
		t.Fatal("备份未保留 v3", err)
	}
	err = db.QueryRow(`select value,(select count(*) from accessory_events),(select quantity from accessory_items),(select count(*) from accessory_boxes) from app_settings where key='schema_version'`).Scan(&v, &n, &q, &b)
	if err != nil || v != 4 || n != 0 || q != 13 || b != 1 {
		t.Fatal("升级后快照异常", v, n, q, b, err)
	}
}
