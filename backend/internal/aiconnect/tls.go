// Package aiconnect 负责 AI 入口的本机加密传输。
// 文件职责：使用标准 TLS 和单次启动的自签证书，客户端只信任当前实例证书。
// 所属模块：backend/internal/aiconnect
// 依赖边界：仅标准库，不修改系统信任库，不关闭证书校验。
package aiconnect

import (
	"crypto/ed25519"
	"crypto/rand"
	"crypto/tls"
	"crypto/x509"
	"errors"
	"math/big"
	"net"
	"net/http"
	"time"
)

// Listen 只绑定 IPv4 回环的空闲端口，永远不跟随局域网监听切换。
func Listen() (net.Listener, Profile, error) {
	pub, priv, err := ed25519.GenerateKey(rand.Reader)
	if err != nil {
		return nil, Profile{}, err
	}
	now := time.Now()
	tmpl := &x509.Certificate{
		SerialNumber: big.NewInt(now.UnixNano()),
		IPAddresses:  []net.IP{net.IPv4(127, 0, 0, 1)},
		NotBefore:    now.Add(-time.Minute), NotAfter: now.AddDate(1, 0, 0),
		KeyUsage:    x509.KeyUsageDigitalSignature,
		ExtKeyUsage: []x509.ExtKeyUsage{x509.ExtKeyUsageServerAuth},
	}
	der, err := x509.CreateCertificate(rand.Reader, tmpl, tmpl, pub, priv)
	if err != nil {
		return nil, Profile{}, err
	}
	cert := tls.Certificate{Certificate: [][]byte{der}, PrivateKey: priv}
	ln, err := tls.Listen("tcp", "127.0.0.1:0", &tls.Config{MinVersion: tls.VersionTLS13, Certificates: []tls.Certificate{cert}})
	if err != nil {
		return nil, Profile{}, err
	}
	return ln, Profile{Address: "https://" + ln.Addr().String(), Cert: der}, nil
}

// Transport 限制专用客户端信任范围，凭证不得经过系统代理或发送到其他入口。
func Transport(p Profile) (*http.Transport, error) {
	cert, err := x509.ParseCertificate(p.Cert)
	if err != nil {
		return nil, errors.New("本机服务证书不可用")
	}
	pool := x509.NewCertPool()
	pool.AddCert(cert)
	return &http.Transport{TLSClientConfig: &tls.Config{MinVersion: tls.VersionTLS13, RootCAs: pool}}, nil
}
