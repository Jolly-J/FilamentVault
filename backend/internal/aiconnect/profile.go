// Package aiconnect 封装随包命令行的本机连接发现。
// 文件职责：定位 fv 和使用系统账号私有目录交换当前进程的短期连接信息。
// 所属模块：backend/internal/aiconnect
// 依赖边界：仅使用标准库，不读取业务数据，不执行外部命令。
package aiconnect

import (
	"bytes"
	"crypto/sha256"
	"encoding/json"
	"errors"
	"fmt"
	"net/url"
	"os"
	"path/filepath"
	"runtime"
)

// Profile 只写入本机私有文件，不通过网页或命令行参数返回。
type Profile struct {
	Address string `json:"address"`
	Cert    []byte `json:"certificate"`
}

// Bundle 返回当前程序同目录的 CLI 和说明文件，兼容 Windows 便携包。
func Bundle() (string, string, error) {
	exe, err := os.Executable()
	if err != nil {
		return "", "", err
	}
	folder := filepath.Dir(exe)
	name := "fv"
	if runtime.GOOS == "windows" {
		name += ".exe"
	}
	return filepath.Join(folder, name), filepath.Join(folder, "filament-vault", "SKILL.md"), nil
}

// Path 用程序的完整位置区分多份便携包，避免全局“最后打开的库”误选目标。
func Path(cli string) (string, error) {
	root, err := os.UserConfigDir()
	if err != nil {
		return "", err
	}
	return filepath.Join(root, "filament-vault", "ai", fmt.Sprintf("%x.json", sha256.Sum256([]byte(cli)))), nil
}

// Write 先完成私有临时文件再原子替换，外部进程不会读到一半的配置。
func Write(path string, p Profile) error {
	raw, err := json.Marshal(p)
	if err != nil {
		return err
	}
	return save(path, raw)
}

func save(path string, raw []byte) error {
	dir := filepath.Dir(path)
	if err := os.MkdirAll(dir, 0700); err != nil {
		return err
	}
	tmp, err := os.CreateTemp(dir, ".profile-*")
	if err != nil {
		return err
	}
	defer os.Remove(tmp.Name())
	_, err = tmp.Write(raw)
	closeErr := tmp.Close()
	if err != nil {
		return err
	}
	if closeErr != nil {
		return closeErr
	}
	return os.Rename(tmp.Name(), path)
}

// Read 从发现文件加载地址和公有证书，禁止将后续凭证发送到非本机地址。
func Read(path string) (Profile, error) {
	var p Profile
	raw, err := os.ReadFile(path)
	if err != nil {
		return p, errors.New("未连接。请打开同目录的耗材库，在设置中开启 AI 接入")
	}
	if json.Unmarshal(raw, &p) != nil || len(p.Cert) == 0 {
		return Profile{}, errors.New("本机连接无效，请重新开启 AI 接入")
	}
	u, err := url.Parse(p.Address)
	if err != nil || u.Scheme != "https" || u.Hostname() != "127.0.0.1" || u.Port() == "" || p.Address != "https://127.0.0.1:"+u.Port() {
		return Profile{}, errors.New("无效的本机地址")
	}
	return p, nil
}

// Remove 退出时仅移除本进程发布的非机密连接描述，其他实例不受影响。
func Remove(path string, cert []byte) {
	if p, err := Read(path); err == nil && bytes.Equal(p.Cert, cert) {
		_ = os.Remove(path)
	}
}

// StoreKey 由获批的 CLI 独立保存 API Key，不写进地址文件、预览和终端输出。
func StoreKey(path, key string) error {
	if len(key) < 32 {
		return errors.New("授权结果无效")
	}
	return save(path+".key", []byte(key))
}

// LoadKey 在同一安装目录和系统用户下复用已授权连接。
func LoadKey(path string) (string, error) {
	b, err := os.ReadFile(path + ".key")
	if err != nil || len(b) < 32 {
		return "", errors.New("尚未配置 API Key，请运行 fv ai connect 并请用户在系统窗口确认")
	}
	return string(b), nil
}

// ClearKey 撤销时清除本地存储。服务端同步失效，删除失败也不能继续使用。
func ClearKey(path string) { _ = os.Remove(path + ".key") }
