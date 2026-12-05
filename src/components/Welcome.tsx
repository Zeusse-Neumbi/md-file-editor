import { pickFile, pickFolder } from "../lib/filePicker";
import { Icon } from "./Icon";

export function Welcome() {
  return (
    <section
      aria-labelledby="welcome-title"
      className="grid flex-1 place-items-center overflow-auto bg-canvas px-6 py-12"
      data-testid="welcome"
    >
      <div className="w-full max-w-[720px] text-center">
        <Icon className="mx-auto mb-5 h-11 w-11 text-accent" name="mark" />
        <h1
          className="text-balance font-serif text-[34px] font-medium leading-[1.15] tracking-[-0.02em] text-primary"
          id="welcome-title"
        >
          Write in Markdown.
          <br />
          Keep your files.
        </h1>
        <p className="mx-auto mt-3 max-w-[52ch] text-[15px] leading-relaxed text-secondary">
          Open a document, or bring a folder. Everything stays on your computer.
        </p>

        <div className="mt-7 flex flex-wrap items-center justify-center gap-2">
          <button
            className="inline-flex h-8 items-center gap-1.5 rounded-md bg-accent px-3 text-xs font-medium text-accent-contrast transition-colors hover:bg-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            onClick={pickFile}
            type="button"
          >
            <Icon className="h-3.5 w-3.5" name="file" />
            Open file
          </button>
          <button
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-strong bg-surface-raised px-3 text-xs font-medium text-primary transition-colors hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            onClick={pickFolder}
            type="button"
          >
            <Icon className="h-3.5 w-3.5" name="folder" />
            Open folder
          </button>
        </div>

        <p className="mt-3 text-[11px] text-tertiary">
          or drop a file or folder anywhere in this window
        </p>

        <div className="mt-12 flex items-center justify-center gap-1.5 text-[11.5px] text-tertiary">
          <Icon className="h-3.5 w-3.5" name="shield" />
          No account. No telemetry. Plain Markdown.
        </div>
      </div>
    </section>
  );
}
