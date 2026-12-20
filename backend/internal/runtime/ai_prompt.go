// Package runtime 管理本机系统级交互。
// 文件职责：调用宿主确认框，只有用户明确允许才返回成功。
// 所属模块：backend/internal/runtime
// 依赖边界：不接触密钥和数据库，提示文本作为参数传递，禁止拼接执行脚本。
package runtime

import (
	"context"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"strings"
)

// ApproveAI 确认由宿主服务发起，网页和 CLI 都没有可以代替用户点击的批准接口。
func ApproveAI(ctx context.Context, message string) bool {
	switch runtime.GOOS {
	case "darwin":
		const script = `on run argv
   set answer to display dialog (item 1 of argv) with title "FilamentVault · AI 接入" buttons {"拒绝", "允许"} default button "拒绝" cancel button "拒绝" with icon caution giving up after 90
   if gave up of answer then return "timeout"
   return button returned of answer
  end run`
		out, err := exec.CommandContext(ctx, "/usr/bin/osascript", "-e", script, "--", message).Output()
		return err == nil && strings.TrimSpace(string(out)) == "允许"
	case "windows":
		const script = `Add-Type -AssemblyName PresentationFramework
  $choice=[System.Windows.MessageBox]::Show($env:FV_APPROVAL_TEXT,'FilamentVault','YesNo','Warning','No')
  if ($choice -ne 'Yes') { exit 1 }`
		path := filepath.Join(os.Getenv("SystemRoot"), "System32", "WindowsPowerShell", "v1.0", "powershell.exe")
		cmd := exec.CommandContext(ctx, path, "-NoProfile", "-NonInteractive", "-Command", script)
		cmd.Env = append(os.Environ(), "FV_APPROVAL_TEXT="+message)
		return cmd.Run() == nil
	default:
		return exec.CommandContext(ctx, "zenity", "--question", "--default-cancel", "--timeout=90", "--title=FilamentVault", "--text="+message).Run() == nil
	}
}
