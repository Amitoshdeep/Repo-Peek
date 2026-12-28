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
    <div className="min-w-0 border-t border-l border-[#E3E1DC] px-4 py-4 first:border-l [&:nth-child(2n)]:border-r sm:[&:nth-child(2n)]:border-r-0 sm:[&:nth-child(4n)]:border-r sm:px-5 sm:py-5">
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
    <main className="min-h-screen bg-[#F8F7F4] px-5 text-[#151515] sm:px-8">
      <header className="mx-auto flex w-full max-w-[1080px] items-center justify-between border-b border-[#E3E1DC] py-5 sm:py-6">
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

      <div className="mx-auto w-full max-w-[1080px]">
        <section className="grid gap-8 pt-16 sm:pt-24 lg:grid-cols-[1.4fr_0.6fr] lg:items-end lg:gap-16">
          <div>
            <p className="mb-6 font-mono text-[10px] tracking-[0.16em] text-[#68665F] sm:text-[11px]">
              OPEN SOURCE, IN FOCUS
            </p>
            <h1 className="text-[clamp(3.5rem,9vw,7.25rem)] font-semibold leading-[0.98] tracking-[-0.075em]">
              Every repo,
              <br />
              <span className="inline-block bg-[#D9F542] px-[0.09em] leading-[1.04]">
                in focus.
              </span>
            </h1>
          </div>
          <div className="max-w-[290px] pb-1 lg:justify-self-end">
            <p className="mb-3 font-mono text-[10px] tracking-[0.14em] text-[#68665F]">
              01 / A QUICK READ
            </p>
            <p className="text-sm leading-6 text-[#55534F] sm:text-[15px]">
              A precise snapshot of a GitHub project: stars, forks, language
              and open issues.
            </p>
          </div>
        </section>

        <section className="mt-14 border-t border-[#E3E1DC] pt-5 sm:mt-[72px]">
          <div className="mb-3 flex items-center justify-between">
            <label
              className="font-mono text-[10px] tracking-[0.14em] text-[#68665F] sm:text-[11px]"
              htmlFor="repository-url"
            >
              02 / REPOSITORY URL
            </label>
            <span className="font-mono text-[10px] text-[#77756F]">
              GITHUB
            </span>
          </div>
          <form
            className="flex flex-col gap-2 border border-[#151515] p-2 transition-colors duration-200 focus-within:outline focus-within:outline-1 focus-within:outline-offset-2 focus-within:outline-[#D9F542] sm:flex-row sm:items-stretch sm:gap-0 sm:p-1.5"
            onSubmit={handleSubmit}
          >
            <input
              autoComplete="off"
              className="h-12 min-w-0 flex-1 bg-[#F8F7F4] px-3 font-mono text-[13px] text-[#151515] outline-none placeholder:text-[#77756F] focus-visible:outline-none sm:h-[54px] sm:px-4 sm:text-sm"
              id="repository-url"
              onChange={(event) => setUrl(event.target.value)}
              placeholder="https://github.com/owner/repository"
              type="url"
              value={url}
            />
            <button
              className="flex h-12 items-center justify-center gap-5 bg-[#151515] px-5 text-[13px] font-medium text-[#F8F7F4] transition-colors duration-200 hover:bg-[#34342F] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#151515] disabled:cursor-not-allowed disabled:bg-[#55534F] sm:h-[54px] sm:min-w-[180px] sm:px-6"
              disabled={isLoading || !url.trim()}
              type="submit"
            >
              {isLoading ? "Looking up…" : "Inspect repository"}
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
          <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2">
            <span className="mr-1 font-mono text-[10px] tracking-[0.12em] text-[#68665F]">
              EXAMPLES
            </span>
            {examples.map((example) => (
              <button
                className="border-b border-transparent py-1 font-mono text-[11px] text-[#55534F] transition-colors duration-200 hover:border-[#151515] hover:text-[#151515] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#151515] disabled:cursor-not-allowed disabled:opacity-50"
                disabled={isLoading}
                key={example.url}
                onClick={() => handleExample(example.url)}
                type="button"
              >
                {example.label}
              </button>
            ))}
          </div>
        </section>

        <section aria-live="polite" className="mt-16 pb-16 sm:mt-20">
          <div className="flex items-center justify-between border-b border-[#151515] pb-3">
            <h2 className="font-mono text-[10px] tracking-[0.14em] text-[#68665F] sm:text-[11px]">
              03 / REPOSITORY SPECIFICATION
            </h2>
            <span className="font-mono text-[10px] tracking-[0.12em] text-[#68665F]">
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
              className="border-b border-[#E3E1DC] py-6"
              role="alert"
            >
              <p className="font-mono text-[10px] tracking-[0.14em] text-[#8A3E2F]">
                LOOKUP FAILED
              </p>
              <p className="mt-2 text-sm leading-6 text-[#55534F]">{error}</p>
            </div>
          ) : isLoading ? (
            <div className="flex min-h-28 items-center gap-3 border-b border-[#E3E1DC] py-6">
              <span
                aria-hidden="true"
                className="size-2 bg-[#D9F542]"
              />
              <p className="font-mono text-xs text-[#68665F]">
                Fetching repository details…
              </p>
            </div>
          ) : repository ? (
            <article>
              <div className="grid gap-5 border-b border-[#E3E1DC] py-6 sm:grid-cols-[1fr_auto] sm:items-end sm:gap-8">
                <div className="min-w-0">
                  <a
                    className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#68665F] underline decoration-[#E3E1DC] underline-offset-4 transition-colors duration-200 hover:text-[#151515] hover:decoration-[#151515]"
                    href={submittedUrl}
                    rel="noreferrer"
                    target="_blank"
                  >
                    github.com/{repositoryPath}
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
                  <h3 className="mt-3 break-words text-2xl font-semibold tracking-[-0.055em] sm:text-3xl">
                    {repository.name}
                  </h3>
                  <p className="mt-2 max-w-[640px] text-sm leading-6 text-[#68665F]">
                    {repository.description?.trim() ||
                      "No description provided for this repository."}
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4">
                {specifications.map((specification) => (
                  <SpecItem key={specification.index} {...specification} />
                ))}
              </div>
            </article>
          ) : (
            <p className="border-b border-[#E3E1DC] py-6 text-sm text-[#68665F]">
              Paste a GitHub repository URL above to generate a snapshot.
            </p>
          )}
        </section>
      </div>
    </main>
  );
}
