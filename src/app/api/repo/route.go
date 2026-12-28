package route

import (
	"encoding/json"
	"fmt"
	"net/http"
	"net/url"
	"strings"
)

type Repository struct {
	Name        string `json:"name"`
	Description string `json:"description"`
	Stars       int    `json:"stargazers_count"`
	Forks       int    `json:"forks_count"`
	Language    string `json:"language"`
	OpenIssues  int    `json:"open_issues_count"`
}

func GET(w http.ResponseWriter, r *http.Request) {
	repoUrl := r.URL.Query().Get("url")
	parsedUrl, err := url.Parse(repoUrl)

	if err != nil || parsedUrl.Host != "github.com" {
		http.Error(w, "Invalid URL", http.StatusBadRequest)
		return
	}

	parts := strings.Split(
		strings.Trim(parsedUrl.Path, "/"),
		"/",
	)

	if len(parts) != 2 || parts[0] == "" || parts[1] == "" {
		http.Error(w, "URL must contain an owner and repository name", http.StatusBadRequest)
		return
	}

	owner := parts[0]
	repo := parts[1]

	apiUrl := fmt.Sprintf(
		"https://api.github.com/repos/%s/%s",
		owner,
		repo,
	)

	res, err := http.Get(apiUrl)

	if err != nil {
		http.Error(w, "Failed to fetch repo", http.StatusBadGateway)
		return
	}

	if res.StatusCode != http.StatusOK {
		http.Error(w, "Repository not found or GitHub API error", res.StatusCode)
		return
	}

	var repository Repository

	err = json.NewDecoder(res.Body).Decode(&repository)

	if err != nil {
		http.Error(w, "Failed to fetch Github Response", http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(repository)
	defer res.Body.Close()
}
