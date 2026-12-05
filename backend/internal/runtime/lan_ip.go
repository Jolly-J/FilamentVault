// Package runtime 提供 Docker/NAS 与本地桌面便携版的双形态运行管理能力。
// 文件职责：枚举宿主机当前可用的局域网私有 IPv4 地址，优先返回 192.168.x.x 网段用于手机扫码访问。
// 所属模块：backend/internal/runtime
// 依赖边界：仅依赖 Go 标准库 net/sort，禁止引入业务或 HTTP 框架依赖。
package runtime

import (
	"net"
	"sort"
	"strings"
)

// ListLanIPv4 返回本机所有已启用的非回环私有 IPv4 地址列表。
func ListLanIPv4() []string {
	ifaces, err := net.Interfaces()
	if err != nil {
		return nil
	}

	var ips []string
	seen := make(map[string]struct{})
	for _, iface := range ifaces {
		if iface.Flags&net.FlagUp == 0 || iface.Flags&net.FlagLoopback != 0 {
			continue
		}
		addrs, err := iface.Addrs()
		if err != nil {
			continue
		}
		for _, addr := range addrs {
			ipNet, ok := addr.(*net.IPNet)
			if !ok || ipNet.IP == nil {
				continue
			}
			v4 := ipNet.IP.To4()
			if v4 == nil || v4.IsLoopback() || v4.IsLinkLocalUnicast() || !v4.IsPrivate() {
				continue
			}
			s := v4.String()
			if _, exists := seen[s]; !exists {
				seen[s] = struct{}{}
				ips = append(ips, s)
			}
		}
	}

	sort.Slice(ips, func(i, j int) bool {
		pi := strings.HasPrefix(ips[i], "192.168.")
		pj := strings.HasPrefix(ips[j], "192.168.")
		if pi != pj {
			return pi
		}
		return ips[i] < ips[j]
	})
	return ips
}
