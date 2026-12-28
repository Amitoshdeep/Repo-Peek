"use client";

import Link from "next/link";
import { FormEvent, useRef, useState } from "react";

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

function Stat({
  label,
  value,
  icon,
}: {
  label: string;
  value: number;
  icon: "star" | "fork" | "issue";
}) {
  const paths = {
    star: (
      <path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3l-5.6 2.9 1.1-6.2L3 9.6l6.2-.9L12 3Z" />
    ),
    fork: (
      <path d="M6 3v12m0 0a3 3 0 1 0 3 3m-3-3a3 3 0 1 1 3 3m6-12v3a3 3 0 0 1-3 3H9m6-6a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z" />
    ),
    issue: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 8v4m0 4h.01" />
      </>
    ),
  };

  return (
    <div className="flex items-center gap-3">
      <span className="flex size-9 items-center justify-center rounded-lg border border-white/[0.07] bg-white/[0.03] text-zinc-400">
        <svg
          aria-hidden="true"
          className="size-4"
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.6"
          viewBox="0 0 24 24"
        >
          {paths[icon]}
        </svg>
      </span>
      <span>
        <span className="block text-xs text-zinc-500">{label}</span>
        <span className="mt-0.5 block font-mono text-sm font-medium text-zinc-200">
          {numberFormatter.format(value)}
        </span>
      </span>
    </div>
  );
}

export default function Home() {
  const [url, setUrl] = useState("");
  const [repository, setRepository] = useState<Repository | null>(null);
  const [submittedUrl, setSubmittedUrl] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const requestInProgress = useRef(false);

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

  return (
    <main className="relative flex min-h-screen flex-col overflow-hidden px-5">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-[-430px] h-[620px] w-[760px] -translate-x-1/2 rounded-full bg-violet-600/[0.11] blur-[120px]"
      />

      <header className="relative mx-auto flex w-full max-w-[700px] items-center justify-between pt-7 sm:pt-9">
        <Link
          aria-label="RepoPeek home"
          className="flex items-center gap-2.5"
          href="/"
        >
          <span className="flex size-8 items-center justify-center rounded-[10px] border border-violet-300/20 bg-violet-400/[0.12] text-violet-300">
            <svg
              aria-hidden="true"
              className="size-[17px]"
              fill="none"
              viewBox="0 0 20 20"
            >
              <path
                d="M3 10s2.5-4 7-4 7 4 7 4-2.5 4-7 4-7-4-7-4Z"
                stroke="currentColor"
                strokeWidth="1.5"
              />
              <circle cx="10" cy="10" r="1.75" fill="currentColor" />
            </svg>
          </span>
          <span className="text-sm font-semibold tracking-[-0.02em] text-zinc-100">
            RepoPeek
          </span>
        </Link>
        <span className="rounded-full border border-white/[0.08] bg-white/[0.025] px-3 py-1.5 font-mono text-[10px] tracking-wide text-zinc-400">
          NEXT.JS <span className="px-1 text-zinc-600">+</span> GO
        </span>
      </header>

      <section className="relative mx-auto flex w-full max-w-[700px] flex-1 flex-col items-center pt-[76px] sm:pt-[112px]">
        <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-violet-300/15 bg-violet-300/[0.06] px-3 py-1.5 text-[11px] font-medium tracking-wide text-violet-200/80">
          <span className="size-1.5 rounded-full bg-violet-300 shadow-[0_0_10px_2px_rgba(167,139,250,0.55)]" />
          A clearer view of open source
        </div>
        <h1 className="max-w-[620px] text-center text-[42px] font-semibold leading-[1.08] tracking-[-0.055em] text-zinc-50 sm:text-[62px]">
          Get to know
          <br />
          <span className="bg-gradient-to-r from-violet-300 via-violet-200 to-indigo-300 bg-clip-text text-transparent">
            any repository.
          </span>
        </h1>
        <p className="mt-5 max-w-[430px] text-center text-sm leading-6 text-zinc-400 sm:text-[15px]">
          A quick, clean snapshot of the projects you love.
          <br className="hidden sm:block" /> Paste a GitHub URL and take a peek.
        </p>

        <div className="mt-9 w-full">
          <form
            className="group flex flex-col gap-2 rounded-2xl border border-white/[0.09] bg-[#111113] p-2 shadow-[0_18px_70px_-35px_rgba(0,0,0,0.9)] transition focus-within:border-violet-300/40 focus-within:shadow-[0_0_0_3px_rgba(167,139,250,0.08),0_18px_70px_-35px_rgba(0,0,0,0.9)] sm:flex-row sm:items-center"
            onSubmit={handleSubmit}
          >
            <label className="sr-only" htmlFor="repository-url">
              GitHub repository URL
            </label>
            <div className="flex min-w-0 flex-1 items-center gap-3 px-3 sm:px-2">
              <svg
                aria-hidden="true"
                className="size-[18px] shrink-0 text-zinc-500"
                fill="currentColor"
                viewBox="0 0 24 24"
              >
                <path d="M12 .9a11.1 11.1 0 0 0-3.51 21.63c.56.1.76-.24.76-.54v-2.1c-3.1.67-3.76-1.32-3.76-1.32-.5-1.3-1.24-1.65-1.24-1.65-1.01-.69.08-.68.08-.68 1.12.08 1.71 1.15 1.71 1.15 1 .1.77 2.6 4.53 1.83.1-.72.39-1.22.7-1.5-2.48-.28-5.09-1.24-5.09-5.52 0-1.22.44-2.22 1.15-3-.12-.28-.5-1.42.11-2.96 0 0 .94-.3 3.05 1.14a10.6 10.6 0 0 1 5.55 0c2.11-1.43 3.04-1.14 3.04-1.14.61 1.54.23 2.68.12 2.96.71.78 1.14 1.78 1.14 3 0 4.29-2.62 5.24-5.11 5.51.4.35.75 1.02.75 2.06v3.05c0 .3.2.65.77.54A11.1 11.1 0 0 0 12 .9Z" />
              </svg>
              <input
                autoComplete="url"
                className="h-11 min-w-0 flex-1 bg-transparent text-[13px] text-zinc-100 outline-none placeholder:text-zinc-600 sm:text-sm"
                id="repository-url"
                onChange={(event) => setUrl(event.target.value)}
                placeholder="https://github.com/owner/repository"
                type="url"
                value={url}
              />
            </div>
            <button
              className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-violet-300 px-5 text-[13px] font-semibold text-[#17131e] transition hover:bg-violet-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-200 disabled:cursor-not-allowed disabled:opacity-60"
              disabled={isLoading || !url.trim()}
              type="submit"
            >
              {isLoading ? (
                <>
                  <span className="size-3.5 animate-spin rounded-full border-2 border-[#17131e]/25 border-t-[#17131e]" />
                  Looking up
                </>
              ) : (
                <>
                  Peek repository
                  <svg
                    aria-hidden="true"
                    className="size-4"
                    fill="none"
                    viewBox="0 0 20 20"
                  >
                    <path
                      d="M4 10h12m-5-5 5 5-5 5"
                      stroke="currentColor"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="1.5"
                    />
                  </svg>
                </>
              )}
            </button>
          </form>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-x-2 gap-y-2 text-[11px]">
            <span className="mr-1 text-zinc-600">TRY AN EXAMPLE</span>
            {examples.map((example) => (
              <button
                className="rounded-md px-1.5 py-1 font-mono text-zinc-400 transition hover:bg-white/[0.05] hover:text-violet-200 focus-visible:outline-2 focus-visible:outline-violet-300 disabled:opacity-50"
                disabled={isLoading}
                key={example.url}
                onClick={() => handleExample(example.url)}
                type="button"
              >
                {example.label}
              </button>
            ))}
          </div>
        </div>

        <div aria-live="polite" className="mt-9 w-full pb-12">
          {error ? (
            <div
              className="rounded-xl border border-red-400/15 bg-red-400/[0.06] px-4 py-3.5 text-sm text-red-200"
              role="alert"
            >
              <span className="font-medium">Couldn’t load repository.</span>{" "}
              <span className="text-red-200/75">{error}</span>
            </div>
          ) : isLoading ? (
            <div className="animate-pulse rounded-2xl border border-white/[0.08] bg-[#101012] p-5 sm:p-6">
              <div className="h-4 w-40 rounded bg-white/[0.08]" />
              <div className="mt-3 h-3 w-3/4 rounded bg-white/[0.05]" />
              <div className="mt-7 grid grid-cols-2 gap-4 sm:grid-cols-3">
                {[0, 1, 2].map((item) => (
                  <div className="h-10 rounded bg-white/[0.04]" key={item} />
                ))}
              </div>
            </div>
          ) : repository ? (
            <article className="rounded-2xl border border-white/[0.09] bg-[#101012]/90 p-5 shadow-[0_20px_80px_-50px_rgba(0,0,0,0.9)] transition hover:border-white/[0.14] sm:p-6">
              <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-start">
                <div className="min-w-0">
                  <p className="mb-2 font-mono text-[11px] text-zinc-500">
                    github.com/{repositoryPath}
                  </p>
                  <h2 className="break-words text-xl font-semibold tracking-[-0.03em] text-zinc-100 sm:text-2xl">
                    {repository.name}
                  </h2>
                  <p className="mt-2 max-w-[480px] text-sm leading-6 text-zinc-400">
                    {repository.description?.trim() ||
                      "No description provided for this repository."}
                  </p>
                </div>
                {repository.language ? (
                  <span className="inline-flex w-fit shrink-0 items-center gap-2 rounded-full border border-white/[0.08] bg-white/[0.025] px-3 py-1.5 text-xs text-zinc-300">
                    <span className="size-2 rounded-full bg-violet-300" />
                    {repository.language}
                  </span>
                ) : (
                  <span className="w-fit shrink-0 rounded-full border border-white/[0.08] bg-white/[0.025] px-3 py-1.5 text-xs text-zinc-500">
                    Language not specified
                  </span>
                )}
              </div>
              <div className="mt-6 grid grid-cols-2 gap-y-5 border-t border-white/[0.07] pt-5 sm:grid-cols-3">
                <Stat
                  icon="star"
                  label="Stars"
                  value={repository.stargazers_count}
                />
                <Stat
                  icon="fork"
                  label="Forks"
                  value={repository.forks_count}
                />
                <Stat
                  icon="issue"
                  label="Open issues"
                  value={repository.open_issues_count}
                />
              </div>
            </article>
          ) : (
            <div className="flex min-h-[145px] flex-col items-center justify-center rounded-2xl border border-dashed border-white/[0.08] bg-white/[0.012] px-5 text-center">
              <span className="mb-3 flex size-9 items-center justify-center rounded-full border border-white/[0.08] bg-white/[0.025] text-zinc-500">
                <svg
                  aria-hidden="true"
                  className="size-4"
                  fill="none"
                  viewBox="0 0 20 20"
                >
                  <circle
                    cx="8.75"
                    cy="8.75"
                    r="5.75"
                    stroke="currentColor"
                    strokeWidth="1.4"
                  />
                  <path
                    d="m13 13 4 4"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeWidth="1.4"
                  />
                </svg>
              </span>
              <p className="text-sm font-medium text-zinc-300">
                Your next favorite project is a peek away
              </p>
              <p className="mt-1 text-xs text-zinc-600">
                Repository details will show up right here.
              </p>
            </div>
          )}
        </div>
      </section>

      <footer className="relative mx-auto flex w-full max-w-[700px] justify-between border-t border-white/[0.06] py-5 text-[11px] text-zinc-600">
        <span>Made for curious developers.</span>
        <span className="font-mono">REPOPEEK / 01</span>
      </footer>
    </main>
  );
}
