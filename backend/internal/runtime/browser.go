// Package runtime 提供 Docker/NAS 与本地桌面便携版的双形态运行管理能力。
// 文件职责：在桌面便携版启动就绪后，按操作系统唤起默认浏览器访问本地界面。
// 所属模块：backend/internal/runtime
// 依赖边界：仅依赖 Go 标准库 os/exec/runtime，失败仅记日志不阻断主服务。
package runtime

import (
	"log"
	"os/exec"
	stdruntime "runtime"
)

// OpenBrowser 异步调用宿主系统默认浏览器打开指定地址。
func OpenBrowser(url string) {
	go func() {
		var cmd *exec.Cmd
		switch stdruntime.GOOS {
		case "darwin":
			cmd = exec.Command("open", url)
		case "windows":
			cmd = exec.Command("rundll32", "url.dll,FileProtocolHandler", url)
		default:
			cmd = exec.Command("xdg-open", url)
		}
		if err := cmd.Start(); err != nil {
			log.Printf("自动打开浏览器失败，请手动访问 %s (%v)", url, err)
		}
	}()
}
