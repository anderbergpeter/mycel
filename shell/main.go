// Mycel launcher: serves the embedded game on localhost and opens it in its own app window.
package main

import (
	_ "embed"
	"io"
	"net"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"strings"
	"sync/atomic"
	"time"
)

//go:embed web/index.html
var page []byte

const fixed = "127.0.0.1:47814"
const version = "mycel 8"

func browsers() []string {
	if b := os.Getenv("MYCEL_BROWSER"); b != "" {
		return []string{b}
	}
	var out []string
	for _, rel := range []string{`Microsoft\Edge\Application\msedge.exe`, `Google\Chrome\Application\chrome.exe`} {
		for _, env := range []string{"ProgramFiles(x86)", "ProgramFiles", "ProgramW6432", "LocalAppData"} {
			if d := os.Getenv(env); d != "" {
				p := filepath.Join(d, rel)
				if _, err := os.Stat(p); err == nil {
					out = append(out, p)
				}
			}
		}
	}
	return out
}

func open(url string) *exec.Cmd {
	dir, err := os.UserCacheDir()
	if err != nil {
		dir = os.TempDir()
	}
	dir = filepath.Join(dir, "Mycel")
	os.MkdirAll(dir, 0o755)
	args := []string{"--app=" + url, "--user-data-dir=" + dir, "--no-first-run", "--no-default-browser-check", "--start-maximized", "--autoplay-policy=no-user-gesture-required",
		"--force_high_performance_gpu", "--disable-extensions", "--disable-sync", "--disable-session-crashed-bubble", "--disable-background-mode", "--edge-skip-compat-layer-relaunch"}
	if x := os.Getenv("MYCEL_ARGS"); x != "" {
		args = append(args, filepath.SplitList(x)...)
	}
	for _, b := range browsers() {
		c := exec.Command(b, args...)
		if c.Start() == nil {
			return c
		}
	}
	if runtime.GOOS == "windows" { // last resort: the default browser
		exec.Command("rundll32", "url.dll,FileProtocolHandler", url).Start()
	}
	return nil
}

func main() {
	l, err := net.Listen("tcp", fixed)
	if err != nil {
		c := http.Client{Timeout: 2 * time.Second}
		if r, e := c.Get("http://" + fixed + "/ping"); e == nil {
			b, _ := io.ReadAll(io.LimitReader(r.Body, 16))
			r.Body.Close()
			if string(b) == version { // already running, just bring up a window
				open("http://" + fixed + "/?app=1")
				return
			}
			if strings.HasPrefix(string(b), "mycel") { // an older version is still open, replace it
				if q, e := c.Get("http://" + fixed + "/quit"); e == nil {
					q.Body.Close()
				}
				for i := 0; i < 20 && err != nil; i++ {
					time.Sleep(200 * time.Millisecond)
					l, err = net.Listen("tcp", fixed)
				}
			}
		}
		if err != nil {
			l, err = net.Listen("tcp", "127.0.0.1:0")
		}
		if err != nil {
			os.Exit(1)
		}
	}
	var last atomic.Int64
	last.Store(time.Now().Unix())
	quit := make(chan struct{}, 1)
	mux := http.NewServeMux()
	mux.HandleFunc("/ping", func(w http.ResponseWriter, _ *http.Request) {
		last.Store(time.Now().Unix())
		io.WriteString(w, version)
	})
	mux.HandleFunc("/quit", func(w http.ResponseWriter, _ *http.Request) {
		io.WriteString(w, "ok")
		select {
		case quit <- struct{}{}:
		default:
		}
	})
	mux.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path != "/" {
			http.NotFound(w, r)
			return
		}
		w.Header().Set("Content-Type", "text/html; charset=utf-8")
		w.Header().Set("Cache-Control", "no-store")
		w.Write(page)
	})
	go http.Serve(l, mux)
	cmd := open("http://" + l.Addr().String() + "/?app=1")
	var ended atomic.Bool
	if cmd != nil {
		go func() { cmd.Wait(); ended.Store(true) }()
	}
	t := time.NewTicker(time.Second)
	for {
		select {
		case <-quit:
			time.Sleep(700 * time.Millisecond)
			if cmd != nil && !ended.Load() {
				cmd.Process.Kill()
			}
			return
		case <-t.C:
			idle := time.Now().Unix() - last.Load()
			if (ended.Load() && idle > 12) || idle > 180 {
				if cmd != nil && !ended.Load() {
					cmd.Process.Kill()
				}
				return
			}
		}
	}
}
