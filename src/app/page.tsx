"use client";

import Link from "next/link";
import { FormEvent, useEffect, useRef, useState } from "react";

type Repository = {
  name: string;
  description: string | null;
  stargazers_count: number;
  forks_count: number;
  language: string | null;
  open_issues_count: number;
};

const examples = [
  { label: "vercel / next.js", url: "https://github.com/vercel/next.js" },
  { label: "facebook / react", url: "https://github.com/facebook/react" },
  { label: "golang / go", url: "https://github.com/golang/go" },
];

const numberFormatter = new Intl.NumberFormat("en", {
  notation: "compact",
  maximumFractionDigits: 1,
});

function parseRepositoryUrl(value: string) {
  let url: URL;

  try {
    url = new URL(value.trim());
  } catch {
    throw new Error("Enter a valid GitHub repository URL.");
  }

  const parts = url.pathname.split("/").filter(Boolean);
  if (
    !["http:", "https:"].includes(url.protocol) ||
    url.hostname !== "github.com" ||
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    parts.length !== 2 ||
    !parts[0] ||
    !parts[1]
  ) {
    throw new Error("Use a GitHub URL with an owner and repository name.");
  }

  const repository = parts[1].replace(/\.git$/i, "");
  if (!repository) {
    throw new Error("Enter a repository name in the GitHub URL.");
  }

  return `https://github.com/${parts[0]}/${repository}`;
}

function isRepository(value: unknown): value is Repository {
  if (!value || typeof value !== "object") return false;
  const repository = value as Record<string, unknown>;

  return (
    typeof repository.name === "string" &&
    (typeof repository.description === "string" ||
      repository.description === null) &&
    typeof repository.stargazers_count === "number" &&
    typeof repository.forks_count === "number" &&
    (typeof repository.language === "string" ||
      repository.language === null) &&
    typeof repository.open_issues_count === "number"
  );
}

function SpecItem({
  index,
  label,
  value,
}: {
  index: string;
  label: string;
  value: number | string;
}) {
  const isLanguage = label === "Language";

  return (
    <div className="min-w-0 border-t border-l border-[#E3E1DC] px-4 py-4 transition-colors duration-200 hover:bg-[#F1F0EA] first:border-l [&:nth-child(2n)]:border-r sm:[&:nth-child(2n)]:border-r-0 sm:[&:nth-child(4n)]:border-r sm:px-5 sm:py-5">
      <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#68665F]">
        {index} / {label}
      </p>
      <p
        className={`mt-3 break-words font-mono font-medium leading-none tracking-[-0.05em] text-[#151515] ${
          isLanguage
            ? "flex items-center gap-2 text-base sm:text-lg"
            : "text-2xl sm:text-[2rem]"
        }`}
      >
        {isLanguage && value !== "Not specified" && (
          <span
            aria-hidden="true"
            className="size-2 shrink-0 bg-[#D9F542]"
          />
        )}
        {typeof value === "number" ? numberFormatter.format(value) : value}
      </p>
    </div>
  );
}

function RuleMarkers() {
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 -bottom-[3px] flex justify-between"
    >
      <span className="size-1.5 bg-[#D9F542]" />
      <span className="size-1.5 bg-[#151515]" />
    </span>
  );
}

export default function Home() {
  const [url, setUrl] = useState("");
  const [repository, setRepository] = useState<Repository | null>(null);
  const [submittedUrl, setSubmittedUrl] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const requestInProgress = useRef(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function handleShortcut(event: KeyboardEvent) {
      if (
        event.key !== "/" ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.repeat ||
        event.isComposing
      ) {
        return;
      }

      if (
        event.target instanceof HTMLElement &&
        event.target.closest("input, textarea, select, [contenteditable='true']")
      ) {
        return;
      }

      event.preventDefault();
      inputRef.current?.focus();
    }

    document.addEventListener("keydown", handleShortcut);
    return () => document.removeEventListener("keydown", handleShortcut);
  }, []);

  async function searchRepository(value: string) {
    if (requestInProgress.current) return;
    requestInProgress.current = true;
    setIsLoading(true);
    setError("");
    setRepository(null);

    try {
      const normalizedUrl = parseRepositoryUrl(value);
      setSubmittedUrl(normalizedUrl);
      const response = await fetch(
        `/api/repo?url=${encodeURIComponent(normalizedUrl)}`,
      );

      if (!response.ok) {
        const message = (await response.text()).trim();
        throw new Error(
          message || `Repository lookup failed (${response.status}).`,
        );
      }

      const result: unknown = await response.json();
      if (!isRepository(result)) {
        throw new Error("The API returned repository data in an unexpected format.");
      }

      setRepository(result);
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Something went wrong while looking up this repository.",
      );
    } finally {
      requestInProgress.current = false;
      setIsLoading(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void searchRepository(url);
  }

  function handleExample(exampleUrl: string) {
    setUrl(exampleUrl);
    void searchRepository(exampleUrl);
  }

  const repositoryPath = submittedUrl.replace("https://github.com/", "");

  const specifications = repository
    ? [
        { index: "01", label: "Stars", value: repository.stargazers_count },
        { index: "02", label: "Forks", value: repository.forks_count },
        {
          index: "03",
          label: "Language",
          value: repository.language || "Not specified",
        },
        {
          index: "04",
          label: "Open issues",
          value: repository.open_issues_count,
        },
      ]
    : [];

  return (
    <main className="min-h-screen bg-[#F8F7F4] px-3 text-[#151515] sm:px-6 lg:px-8">
      <div className="repopeek-grid mx-auto min-h-screen max-w-[1200px] border-x border-[#E3E1DC]">
        <header className="flex items-center justify-between border-b border-[#E3E1DC] px-4 py-4 sm:px-7 sm:py-5">
          <Link
            aria-label="RepoPeek home"
            className="group flex items-center gap-2.5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#151515]"
            href="/"
          >
            <span className="relative flex size-7 items-center justify-center border border-[#151515] transition-colors duration-200 group-hover:bg-[#D9F542]">
              <span className="size-2.5 bg-[#D9F542] transition-colors duration-200 group-hover:bg-[#151515]" />
            </span>
            <span className="text-[15px] font-semibold tracking-[-0.045em]">
              RepoPeek
            </span>
          </Link>
          <p className="font-mono text-[10px] tracking-[0.12em] text-[#68665F] sm:text-[11px]">
            NEXT.JS <span className="px-1 text-[#151515]">/</span> GO
          </p>
        </header>

        <section className="relative grid gap-7 border-b border-[#E3E1DC] px-4 py-10 sm:px-7 sm:py-14 lg:grid-cols-4 lg:items-center lg:gap-0 lg:py-[4.5rem]">
          <div className="lg:col-span-3 lg:pr-8">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] tracking-[0.14em] text-[#68665F] sm:mb-6 sm:text-[11px]">
              <span>01 / REPOSITORY INDEX</span>
              <span className="text-[#77756F]">PUBLIC SOURCE / GITHUB</span>
            </div>
            <h1 className="text-[clamp(3.25rem,7.8vw,6.75rem)] font-semibold leading-[0.96] tracking-[-0.075em]">
              Every repo,
              <br />
              <span>
                in focus<span className="text-[#D9F542]">.</span>
              </span>
            </h1>
          </div>
          <div className="border-t border-[#E3E1DC] pt-4 lg:col-span-1 lg:border-l lg:border-t-0 lg:py-2 lg:pl-6 lg:pr-1">
            <p className="mb-2 font-mono text-[10px] tracking-[0.14em] text-[#68665F]">
              01.01 / PURPOSE
            </p>
            <p className="max-w-[300px] text-sm leading-6 text-[#55534F]">
              A compact read on a project’s activity and metadata, pulled
              directly from GitHub.
            </p>
          </div>
          <RuleMarkers />
        </section>

        <section className="relative border-b border-[#E3E1DC] px-4 py-5 sm:px-7 sm:py-6">
          <div className="mb-3 flex items-center justify-between gap-3">
            <label
              className="font-mono text-[10px] tracking-[0.14em] text-[#68665F] sm:text-[11px]"
              htmlFor="repository-url"
            >
              02 / REPOSITORY URL
            </label>
            <div className="flex items-center gap-3 font-mono text-[9px] text-[#77756F] sm:gap-4 sm:text-[10px]">
              <span>GITHUB</span>
              <span className="flex items-center gap-1.5">
                PRESS
                <kbd className="inline-flex size-5 items-center justify-center border border-[#E3E1DC] text-[#55534F]">
                  /
                </kbd>
              </span>
            </div>
          </div>
          <form
            className="flex items-stretch gap-0 border border-[#151515] p-1.5 transition-colors duration-200 focus-within:outline focus-within:outline-1 focus-within:outline-offset-2 focus-within:outline-[#D9F542]"
            onSubmit={handleSubmit}
          >
            <input
              autoComplete="off"
              aria-describedby={error ? "repository-error" : undefined}
              aria-invalid={Boolean(error)}
              className="h-12 min-w-0 flex-1 bg-[#F8F7F4] px-2 font-mono text-[12px] text-[#151515] outline-none placeholder:text-[#77756F] focus-visible:outline-none sm:h-[54px] sm:px-4 sm:text-sm"
              id="repository-url"
              onChange={(event) => setUrl(event.target.value)}
              placeholder="https://github.com/owner/repository"
              ref={inputRef}
              type="url"
              value={url}
            />
            <button
              className="flex h-12 shrink-0 items-center justify-center gap-2 bg-[#151515] px-3 text-xs font-medium text-[#F8F7F4] transition-colors duration-200 hover:bg-[#34342F] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#151515] disabled:cursor-not-allowed disabled:bg-[#55534F] sm:h-[54px] sm:min-w-[180px] sm:gap-5 sm:px-6 sm:text-[13px]"
              disabled={isLoading || !url.trim()}
              type="submit"
            >
              {isLoading ? (
                <>
                  <span className="sm:hidden">Loading</span>
                  <span className="hidden sm:inline">Looking up…</span>
                </>
              ) : (
                <>
                  <span className="sm:hidden">Inspect</span>
                  <span className="hidden sm:inline">Inspect repository</span>
                </>
              )}
              {!isLoading && (
                <svg
                  aria-hidden="true"
                  className="size-4 text-[#D9F542]"
                  fill="none"
                  viewBox="0 0 20 20"
                >
                  <path
                    d="M3.5 10h12m-5-5 5 5-5 5"
                    stroke="currentColor"
                    strokeLinecap="square"
                    strokeWidth="1.5"
                  />
                </svg>
              )}
            </button>
          </form>
          <div className="mt-3 flex flex-wrap items-center gap-x-1 gap-y-1 sm:mt-4 sm:gap-x-2">
            <span className="mr-1 py-2 font-mono text-[9px] tracking-[0.12em] text-[#68665F] sm:text-[10px]">
              EXAMPLES
            </span>
            {examples.map((example) => (
              <button
                className="min-h-9 border-b border-transparent px-2 py-2 font-mono text-[11px] text-[#55534F] transition-colors duration-200 hover:border-[#151515] hover:bg-[#F1F0EA] hover:text-[#151515] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#151515] disabled:cursor-not-allowed disabled:opacity-50 sm:min-h-10 sm:px-2.5 sm:text-xs"
                disabled={isLoading}
                key={example.url}
                onClick={() => handleExample(example.url)}
                type="button"
              >
                {example.label}
              </button>
            ))}
          </div>
          <RuleMarkers />
        </section>

        <section
          aria-busy={isLoading}
          aria-live="polite"
          className="relative border-b border-[#E3E1DC] px-4 py-6 sm:px-7 sm:py-8"
        >
          <div className="flex items-center justify-between gap-3 border-b border-[#151515] pb-3">
            <h2 className="font-mono text-[10px] tracking-[0.14em] text-[#68665F] sm:text-[11px]">
              03 / REPOSITORY SNAPSHOT
            </h2>
            <span className="font-mono text-[9px] tracking-[0.12em] text-[#68665F] sm:text-[10px]">
              {error
                ? "ERROR"
                : isLoading
                  ? "FETCHING"
                  : repository
                    ? "RESULT"
                    : "AWAITING INPUT"}
            </span>
          </div>

          {error ? (
            <div
              className="border-b border-[#E3E1DC] py-5 sm:py-6"
              role="alert"
            >
              <p className="font-mono text-[10px] tracking-[0.14em] text-[#8A3E2F]">
                LOOKUP FAILED
              </p>
              <p
                className="mt-2 text-sm leading-6 text-[#55534F]"
                id="repository-error"
              >
                {error}
              </p>
            </div>
          ) : isLoading ? (
            <div className="flex min-h-24 items-center gap-3 border-b border-[#E3E1DC] py-5 sm:py-6">
              <span aria-hidden="true" className="repopeek-loading-marker" />
              <p className="font-mono text-xs text-[#68665F]">
                Fetching repository details…
              </p>
            </div>
          ) : repository ? (
            <article className="repopeek-result">
              <div className="grid gap-4 border-b border-[#E3E1DC] py-5 sm:py-6 lg:grid-cols-4">
                <div className="min-w-0 lg:col-span-3 lg:pr-6">
                  <p className="mb-2 font-mono text-[10px] tracking-[0.1em] text-[#68665F]">
                    REPOSITORY / {repositoryPath}
                  </p>
                  <h3 className="break-words text-3xl font-semibold tracking-[-0.06em] sm:text-4xl">
                    {repository.name}
                  </h3>
                  <p className="mt-2 max-w-[640px] text-sm leading-6 text-[#55534F]">
                    {repository.description?.trim() ||
                      "No description provided for this repository."}
                  </p>
                </div>
                <a
                  className="inline-flex min-h-10 items-center gap-2 self-end font-mono text-[10px] text-[#55534F] underline decoration-[#E3E1DC] underline-offset-4 transition-colors duration-200 hover:text-[#151515] hover:decoration-[#151515] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#151515] lg:col-span-1 lg:justify-self-end"
                  href={submittedUrl}
                  rel="noreferrer"
                  target="_blank"
                >
                  OPEN ON GITHUB
                  <svg
                    aria-hidden="true"
                    className="size-3"
                    fill="none"
                    viewBox="0 0 16 16"
                  >
                    <path
                      d="M5 11 11 5M5.5 5H11v5.5"
                      stroke="currentColor"
                      strokeLinecap="square"
                      strokeWidth="1.25"
                    />
                  </svg>
                </a>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4">
                {specifications.map((specification) => (
                  <SpecItem key={specification.index} {...specification} />
                ))}
              </div>
            </article>
          ) : (
            <p className="border-b border-[#E3E1DC] py-5 text-sm text-[#55534F] sm:py-6">
              Paste a GitHub repository URL above to generate a snapshot.
            </p>
          )}
          <RuleMarkers />
        </section>
      </div>
    </main>
  );
}
