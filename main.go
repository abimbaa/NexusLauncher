package main

import (
	"embed"
	"encoding/json"
	"fmt"
	"io"
	"io/ioutil"
	"log"
	"net/http"
	"net/url"
	"os"
	"os/exec"
	"path/filepath"
	"regexp"
	"runtime"
	"strings"
	"syscall"
	"time"
)

//go:embed index.html css/* js/*
var content embed.FS

type LibraryItem struct {
	ID             string   `json:"id"`
	Title          string   `json:"title"`
	Type           string   `json:"type"`
	Tags           []string `json:"tags"`
	IsFavourite    bool     `json:"isFavourite"`
	CurrentSeason  *int     `json:"currentSeason"`
	CurrentEpisode *int     `json:"currentEpisode"`
	Image          string   `json:"image"`
	Executable     string   `json:"executable"`
	IsInstalled    bool     `json:"isInstalled"`
	ForceInstalled bool     `json:"forceInstalled"`
	LastPlayed     int64    `json:"lastPlayed"`
	DateAdded      int64    `json:"dateAdded"`
}

type Settings struct {
	CustomFolders []string `json:"customFolders"`
	SidebarGroups []string `json:"sidebarGroups"`
}

var (
	dataDir      string
	libraryFile  string
	settingsFile string
)

func init() {
	exePath, err := os.Executable()
	if err != nil {
		dataDir = "data"
	} else {
		dataDir = filepath.Join(filepath.Dir(exePath), "data")
	}
	libraryFile = filepath.Join(dataDir, "library.json")
	settingsFile = filepath.Join(dataDir, "settings.json")
}

func isServerRunning(url string) bool {
	client := http.Client{Timeout: 1 * time.Second}
	resp, err := client.Get(url)
	if err != nil {
		return false
	}
	resp.Body.Close()
	return true
}

func handleProxyImage(w http.ResponseWriter, r *http.Request) {
	imgUrl := r.URL.Query().Get("url")
	if imgUrl == "" {
		http.Error(w, "Missing url", http.StatusBadRequest)
		return
	}
	req, _ := http.NewRequest("GET", imgUrl, nil)
	req.Header.Set("User-Agent", "Mozilla/5.0 (Windows NT 10.0; Win64; x64)")
	req.Header.Set("Accept", "image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8")
	req.Header.Set("Referer", "https://duckduckgo.com/")

	resp, err := http.DefaultClient.Do(req)
	if err != nil {
		http.Error(w, "Failed to fetch image", http.StatusInternalServerError)
		return
	}
	defer resp.Body.Close()
	w.Header().Set("Content-Type", resp.Header.Get("Content-Type"))
	w.Header().Set("Cache-Control", "public, max-age=86400")
	io.Copy(w, resp.Body)
}

func main() {
	port := ":9931"
	appUrl := "http://localhost" + port

	if isServerRunning(appUrl) {
		launchBrowser(appUrl, false)
		return
	}

	os.MkdirAll(dataDir, 0755)

	if _, err := os.Stat(libraryFile); os.IsNotExist(err) {
		ioutil.WriteFile(libraryFile, []byte("[]"), 0644)
	}
	if _, err := os.Stat(settingsFile); os.IsNotExist(err) {
		ioutil.WriteFile(settingsFile, []byte(`{"customFolders":[]}`), 0644)
	}

	fs := http.FileServer(http.FS(content))
	http.Handle("/", http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Cache-Control", "no-cache, no-store, must-revalidate")
		w.Header().Set("Pragma", "no-cache")
		w.Header().Set("Expires", "0")
		fs.ServeHTTP(w, r)
	}))

	http.HandleFunc("/api/library", handleLibrary)
	http.HandleFunc("/api/settings", handleSettings)
	http.HandleFunc("/api/scan/steam", handleScanSteam)
	http.HandleFunc("/api/scan/custom", handleScanCustom)
	http.HandleFunc("/api/launch", handleLaunch)
	http.HandleFunc("/api/fetch-image", handleFetchImage)
	http.HandleFunc("/api/dialog/folder", handleDialogFolder)

	http.HandleFunc("/api/dialog/file", handleDialogFile)
	http.HandleFunc("/api/proxy-image", handleProxyImage)

	fmt.Printf("Server running on http://localhost%s\n", port)

	http.HandleFunc("/api/quit", func(w http.ResponseWriter, r *http.Request) {
		w.WriteHeader(http.StatusOK)
		go func() {
			time.Sleep(100 * time.Millisecond)
			os.Exit(0)
		}()
	})

	go launchBrowser(appUrl, true)

	log.Fatal(http.ListenAndServe(port, nil))
}

func launchBrowser(appUrl string, shouldSleep bool) {
	if shouldSleep {
		time.Sleep(1 * time.Second)
	}
	var cmd *exec.Cmd
	if runtime.GOOS == "windows" {
		cmd = exec.Command("cmd", "/c", "start", "msedge", "--app="+appUrl)
		if err := cmd.Run(); err != nil {
			cmd2 := exec.Command("cmd", "/c", "start", appUrl)
			cmd2.Run()
		}
	}
}

func handleLibrary(w http.ResponseWriter, r *http.Request) {
	if r.Method == http.MethodGet {
		data, _ := ioutil.ReadFile(libraryFile)
		
		var items []LibraryItem
		json.Unmarshal(data, &items)
		
		for i, item := range items {
			if item.ForceInstalled {
				items[i].IsInstalled = true
			} else if item.Executable != "" {
				// Only auto-verify local files, NOT steam:// or http:// links
				if !strings.HasPrefix(item.Executable, "steam://") && !strings.HasPrefix(item.Executable, "http://") && !strings.HasPrefix(item.Executable, "https://") {
					if _, err := os.Stat(item.Executable); err == nil {
						items[i].IsInstalled = true
					} else {
						items[i].IsInstalled = false
					}
				}
			}
		}
		
		updatedData, _ := json.Marshal(items)
		ioutil.WriteFile(libraryFile, updatedData, 0644)
		
		w.Header().Set("Content-Type", "application/json")
		w.Write(updatedData)
	} else if r.Method == http.MethodPost {
		body, _ := ioutil.ReadAll(r.Body)
		ioutil.WriteFile(libraryFile, body, 0644)
		w.WriteHeader(http.StatusOK)
	}
}

func handleSettings(w http.ResponseWriter, r *http.Request) {
	if r.Method == http.MethodGet {
		data, _ := ioutil.ReadFile(settingsFile)
		w.Header().Set("Content-Type", "application/json")
		w.Write(data)
	} else if r.Method == http.MethodPost {
		body, _ := ioutil.ReadAll(r.Body)
		ioutil.WriteFile(settingsFile, body, 0644)
		w.WriteHeader(http.StatusOK)
	}
}

func isJunkSteamApp(name string) bool {
	lower := strings.ToLower(name)
	junkWords := []string{
		"proton", "steamworks", "runtime", "easyanticheat", "easy anti-cheat",
		"steamvr", "dedicated server", "sdk", "redistributable", "wallpaper engine",
		"soundtrack", "bonus content", "test server", "test app", "public test",
	}
	for _, word := range junkWords {
		if strings.Contains(lower, word) {
			return true
		}
	}
	return false
}

func getSteamPath() string {
	cmd := exec.Command("reg", "query", `HKCU\Software\Valve\Steam`, "/v", "SteamPath")
	cmd.SysProcAttr = &syscall.SysProcAttr{HideWindow: true}
	out, err := cmd.Output()
	if err == nil {
		lines := strings.Split(string(out), "\n")
		for _, line := range lines {
			if strings.Contains(line, "SteamPath") {
				parts := strings.SplitN(line, "REG_SZ", 2)
				if len(parts) == 2 {
					return strings.TrimSpace(parts[1])
				}
			}
		}
	}
	return `C:\Program Files (x86)\Steam`
}

func handleScanSteam(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}

	steamBase := getSteamPath()
	steamPaths := []string{filepath.Join(steamBase, "steamapps")}
	
	vdfPath := filepath.Join(steamBase, "steamapps", "libraryfolders.vdf")
	vdfContent, err := ioutil.ReadFile(vdfPath)
	if err == nil {
		pathRegex := regexp.MustCompile(`"path"\s+"([^"]+)"`)
		matches := pathRegex.FindAllStringSubmatch(string(vdfContent), -1)
		for _, m := range matches {
			if len(m) > 1 {
				cleanPath := strings.ReplaceAll(m[1], "\\\\", "\\")
				steamPaths = append(steamPaths, filepath.Join(cleanPath, "steamapps"))
			}
		}
	}

	var foundGames []LibraryItem
	
	// Installed Games
	for _, path := range steamPaths {
		files, err := ioutil.ReadDir(path)
		if err != nil {
			continue
		}

		for _, f := range files {
			if !f.IsDir() && strings.HasPrefix(f.Name(), "appmanifest_") && strings.HasSuffix(f.Name(), ".acf") {
				content, err := ioutil.ReadFile(filepath.Join(path, f.Name()))
				if err != nil {
					continue
				}
				
				contentStr := string(content)
				appIdRegex := regexp.MustCompile(`"appid"\s+"(\d+)"`)
				nameRegex := regexp.MustCompile(`"name"\s+"([^"]+)"`)
				appIdMatch := appIdRegex.FindStringSubmatch(contentStr)
				nameMatch := nameRegex.FindStringSubmatch(contentStr)

				if len(appIdMatch) > 1 && len(nameMatch) > 1 {
					appId := appIdMatch[1]
					name := nameMatch[1]
					
					if isJunkSteamApp(name) {
						continue
					}

					item := LibraryItem{
						ID:          "steam_" + appId,
						Title:       name,
						Type:        "game",
						Tags:        []string{"Steam", "Game"},
						IsFavourite: false,
						Image:       fmt.Sprintf("https://steamcdn-a.akamaihd.net/steam/apps/%s/library_600x900.jpg", appId),
						Executable:  "steam://rungameid/" + appId,
						IsInstalled: true,
						DateAdded:   time.Now().UnixMilli(),
					}
					
					if strings.Contains(strings.ToLower(name), "vr") {
						item.Tags = append(item.Tags, "VR")
					}
					
					foundGames = append(foundGames, item)
				}
			}
		}
	}

	includeUninstalled := r.URL.Query().Get("uninstalled") == "true"
	
	foundAppIDs := make(map[string]bool)

	// Uninstalled Games (fetch from UserAppConfig via appdetails API)
	if includeUninstalled {
		userdataPath := filepath.Join(steamBase, "userdata")
		users, err := ioutil.ReadDir(userdataPath)
		if err == nil {
			var latestConfigPath string
			var latestTime time.Time

			for _, u := range users {
				if u.IsDir() {
					localConfigPath := filepath.Join(userdataPath, u.Name(), "config", "localconfig.vdf")
					info, err := os.Stat(localConfigPath)
					if err == nil {
						if info.ModTime().After(latestTime) {
							latestTime = info.ModTime()
							latestConfigPath = localConfigPath
						}
					}
				}
			}

			if latestConfigPath != "" {
				idRegex := regexp.MustCompile(`(?m)^\s*"(\d{2,7})"`)
				content, err := ioutil.ReadFile(latestConfigPath)
				if err == nil {
					matches := idRegex.FindAllStringSubmatch(string(content), -1)
					for _, m := range matches {
						foundAppIDs[m[1]] = true
					}
				}
			}
		}
	}
	
	// Remove already installed games from foundAppIDs
	for _, g := range foundGames {
		idParts := strings.Split(g.ID, "_")
		if len(idParts) > 1 {
			delete(foundAppIDs, idParts[1])
		}
	}
	
	// Read existing library to not add existing games
	var existingLibrary []LibraryItem
	data, _ := ioutil.ReadFile(libraryFile)
	json.Unmarshal(data, &existingLibrary)

	existingMap := make(map[string]bool)
	for _, e := range existingLibrary {
		existingMap[e.ID] = true
		idParts := strings.Split(e.ID, "_")
		if len(idParts) > 1 {
			delete(foundAppIDs, idParts[1])
		}
	}

	// Fetch up to 20 uninstalled games (to respect API limits)
	addedCount := 0
	attempts := 0
	client := &http.Client{Timeout: 3 * time.Second}
	for appId := range foundAppIDs {
		if addedCount >= 20 || attempts >= 50 {
			break
		}
		attempts++
		
		apiURL := "https://store.steampowered.com/api/appdetails?appids=" + appId
		resp, err := client.Get(apiURL)
		if err == nil {
			var apiData map[string]struct {
				Success bool `json:"success"`
				Data    struct {
					Name string `json:"name"`
					Type string `json:"type"`
				} `json:"data"`
			}
			json.NewDecoder(resp.Body).Decode(&apiData)
			resp.Body.Close()

			if appData, ok := apiData[appId]; ok && appData.Success && appData.Data.Type == "game" {
				if !isJunkSteamApp(appData.Data.Name) {
					item := LibraryItem{
						ID:          "steam_" + appId,
						Title:       appData.Data.Name,
						Type:        "game",
						Tags:        []string{"Steam", "Game"},
						Image:       fmt.Sprintf("https://steamcdn-a.akamaihd.net/steam/apps/%s/library_600x900.jpg", appId),
						Executable:  "steam://rungameid/" + appId,
						IsInstalled: false,
						DateAdded:   time.Now().UnixMilli(),
					}
					if strings.Contains(strings.ToLower(appData.Data.Name), "vr") {
						item.Tags = append(item.Tags, "VR")
					}
					foundGames = append(foundGames, item)
					addedCount++
				}
			}
		}
		time.Sleep(150 * time.Millisecond) // Unconditionally sleep to prevent rate limiting
	}

	var newGames []LibraryItem
	for _, g := range foundGames {
		if !existingMap[g.ID] {
			newGames = append(newGames, g)
			existingMap[g.ID] = true
		}
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(newGames)
}

func checkImageExists(imgUrl string) bool {
	req, _ := http.NewRequest("GET", imgUrl, nil)
	req.Header.Set("User-Agent", "Mozilla/5.0")
	req.Header.Set("Accept", "image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8")
	client := &http.Client{Timeout: 3 * time.Second}
	resp, err := client.Do(req)
	if err != nil {
		return false
	}
	defer resp.Body.Close()
	return resp.StatusCode == 200 || resp.StatusCode == 403 // 403 means it exists but is hotlink protected
}

func fetchImageDDG(query string) string {
	client := &http.Client{Timeout: 5 * time.Second}
	req, _ := http.NewRequest("GET", "https://duckduckgo.com/?q="+url.QueryEscape(query), nil)
	req.Header.Set("User-Agent", "Mozilla/5.0")
	resp, err := client.Do(req)
	if err != nil { return "" }
	body, _ := ioutil.ReadAll(resp.Body)
	resp.Body.Close()
	
	vqdRegex := regexp.MustCompile(`vqd=([\d-]+)`)
	matches := vqdRegex.FindStringSubmatch(string(body))
	if len(matches) < 2 { return "" }
	
	searchUrl := fmt.Sprintf("https://duckduckgo.com/i.js?l=us-en&o=json&q=%s&vqd=%s&f=,,,,,&p=1", url.QueryEscape(query), matches[1])
	req2, _ := http.NewRequest("GET", searchUrl, nil)
	req2.Header.Set("User-Agent", "Mozilla/5.0")
	req2.Header.Set("Referer", "https://duckduckgo.com/")
	
	resp2, err := client.Do(req2)
	if err != nil { return "" }
	defer resp2.Body.Close()
	
	var data struct {
		Results []struct {
			Image string `json:"image"`
		} `json:"results"`
	}
	json.NewDecoder(resp2.Body).Decode(&data)
	if len(data.Results) > 0 {
		return data.Results[0].Image
	}
	return ""
}

func fetchImageFromWeb(title string, itemType string) string {
	if itemType == "game" {
		queryUrl := fmt.Sprintf("https://store.steampowered.com/api/storesearch/?term=%s&l=english&cc=US", url.QueryEscape(title))
		resp, err := http.Get(queryUrl)
		if err == nil {
			defer resp.Body.Close()
			var result map[string]interface{}
			if err := json.NewDecoder(resp.Body).Decode(&result); err == nil {
				if items, ok := result["items"].([]interface{}); ok && len(items) > 0 {
					for _, itemInterface := range items {
						if firstItem, ok := itemInterface.(map[string]interface{}); ok {
							if idFloat, ok := firstItem["id"].(float64); ok {
								appId := fmt.Sprintf("%d", int(idFloat))
								imgUrlVert := fmt.Sprintf("https://steamcdn-a.akamaihd.net/steam/apps/%s/library_600x900.jpg", appId)
								if checkImageExists(imgUrlVert) {
									return imgUrlVert
								}
								imgUrl := fmt.Sprintf("https://steamcdn-a.akamaihd.net/steam/apps/%s/header.jpg", appId)
								if checkImageExists(imgUrl) {
									return imgUrl
								}
							}
						}
					}
				}
			}
		}
	} else {
		entity := "movie"
		if itemType == "show" {
			entity = "tvSeason"
		}
		queryUrl := fmt.Sprintf("https://itunes.apple.com/search?term=%s&entity=%s", url.QueryEscape(title), entity)
		resp, err := http.Get(queryUrl)
		if err == nil {
			defer resp.Body.Close()
			var result map[string]interface{}
			if err := json.NewDecoder(resp.Body).Decode(&result); err == nil {
				if results, ok := result["results"].([]interface{}); ok && len(results) > 0 {
					for _, resultInterface := range results {
						if firstResult, ok := resultInterface.(map[string]interface{}); ok {
							if artwork, ok := firstResult["artworkUrl100"].(string); ok {
								imgUrl := strings.ReplaceAll(artwork, "100x100bb", "600x600bb")
								if checkImageExists(imgUrl) {
									return imgUrl
								}
							}
						}
					}
				}
			}
		}
	}

	// Fallback to DuckDuckGo Images
	ddgQuery := title + " cover art"
	if itemType == "game" {
		ddgQuery = title + " game cover vertical"
	} else if itemType == "show" {
		ddgQuery = title + " tv show poster"
	} else if itemType == "movie" {
		ddgQuery = title + " movie poster"
	}
	
	fallbackImg := fetchImageDDG(ddgQuery)
	if fallbackImg != "" {
		if checkImageExists(fallbackImg) {
			return fallbackImg
		}
	}

	return ""
}

func handleFetchImage(w http.ResponseWriter, r *http.Request) {
	title := r.URL.Query().Get("title")
	itemType := r.URL.Query().Get("type")
	
	imgUrl := fetchImageFromWeb(title, itemType)
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]string{"url": imgUrl})
}

func handleScanCustom(w http.ResponseWriter, r *http.Request) {
	data, _ := ioutil.ReadFile(settingsFile)
	var settings Settings
	json.Unmarshal(data, &settings)

	var foundGames []LibraryItem
	for _, folder := range settings.CustomFolders {
		filepath.Walk(folder, func(path string, info os.FileInfo, err error) error {
			if err != nil {
				return nil
			}
			if !info.IsDir() && strings.HasSuffix(strings.ToLower(info.Name()), ".exe") {
				lowerName := strings.ToLower(info.Name())
				if strings.Contains(lowerName, "uninstall") || strings.Contains(lowerName, "crash") || strings.Contains(lowerName, "update") || strings.Contains(lowerName, "setup") {
					return nil
				}
				
				title := strings.TrimSuffix(info.Name(), ".exe")
				imgUrl := fetchImageFromWeb(title, "game")

				item := LibraryItem{
					ID:          "custom_" + info.Name(),
					Title:       title,
					Type:        "game",
					Tags:        []string{"Custom", "Game"},
					IsFavourite: false,
					Image:       imgUrl, // App.js will fallback to SVG if empty
					Executable:  path,
					IsInstalled: true,
				}
				foundGames = append(foundGames, item)
				return filepath.SkipDir
			}
			return nil
		})
	}

	var existingLibrary []LibraryItem
	libData, _ := ioutil.ReadFile(libraryFile)
	json.Unmarshal(libData, &existingLibrary)

	existingMap := make(map[string]bool)
	for _, e := range existingLibrary {
		existingMap[e.ID] = true
	}

	var newGames []LibraryItem
	for _, g := range foundGames {
		if !existingMap[g.ID] {
			newGames = append(newGames, g)
		}
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(newGames)
}

func handleDialogFolder(w http.ResponseWriter, r *http.Request) {
	cmd := exec.Command("powershell", "-STA", "-NoProfile", "-WindowStyle", "Hidden", "-Command", `Add-Type -AssemblyName System.windows.forms; $f = New-Object System.Windows.Forms.FolderBrowserDialog; $f.Description = "Select a Folder"; if ($f.ShowDialog() -eq [System.Windows.Forms.DialogResult]::OK) { Write-Output $f.SelectedPath }`)
	cmd.SysProcAttr = &syscall.SysProcAttr{HideWindow: true}
	out, err := cmd.Output()
	if err != nil {
		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(map[string]string{"path": ""})
		return
	}
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]string{"path": strings.TrimSpace(string(out))})
}

func handleDialogFile(w http.ResponseWriter, r *http.Request) {
	cmd := exec.Command("powershell", "-STA", "-NoProfile", "-WindowStyle", "Hidden", "-Command", `Add-Type -AssemblyName System.windows.forms; $f = New-Object System.Windows.Forms.OpenFileDialog; $f.Filter = "Executables (*.exe)|*.exe|All files (*.*)|*.*"; $f.Title = "Select Executable"; if ($f.ShowDialog() -eq [System.Windows.Forms.DialogResult]::OK) { Write-Output $f.FileName }`)
	cmd.SysProcAttr = &syscall.SysProcAttr{HideWindow: true}
	out, err := cmd.Output()
	if err != nil {
		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(map[string]string{"path": ""})
		return
	}
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]string{"path": strings.TrimSpace(string(out))})
}

func handleLaunch(w http.ResponseWriter, r *http.Request) {
	id := r.URL.Query().Get("id")
	
	data, _ := ioutil.ReadFile(libraryFile)
	var items []LibraryItem
	json.Unmarshal(data, &items)
	
	for _, item := range items {
		if item.ID == id && item.Executable != "" {
			if strings.HasPrefix(item.Executable, "steam://") || strings.HasPrefix(item.Executable, "http://") || strings.HasPrefix(item.Executable, "https://") {
				cmd := exec.Command("cmd", "/c", "start", "", item.Executable)
				cmd.SysProcAttr = &syscall.SysProcAttr{HideWindow: true}
				cmd.Start()
			} else {
				info, err := os.Stat(item.Executable)
				if err == nil && info.IsDir() {
					cmd := exec.Command("explorer", item.Executable)
					cmd.SysProcAttr = &syscall.SysProcAttr{HideWindow: true}
					cmd.Start()
				} else {
					dir := filepath.Dir(item.Executable)
					cmd := exec.Command(item.Executable)
					cmd.Dir = dir
					cmd.SysProcAttr = &syscall.SysProcAttr{HideWindow: true}
					cmd.Start()
				}
			}
			w.WriteHeader(http.StatusOK)
			return
		}
	}
	w.WriteHeader(http.StatusNotFound)
}
