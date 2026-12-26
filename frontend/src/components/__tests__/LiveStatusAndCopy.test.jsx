import React from "react";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { Check, Copy } from "lucide-react";
import LiveAnnouncer from "../LiveAnnouncer";
import LoadingStatus from "../LoadingStatus";
import CopyButton from "../CopyButton";
import ProjectDetail from "../ProjectDetail";
import { Contact } from "../Sections";
import { BrowserRouter, Route, Routes } from "../../utils/router";
import { PortfolioContext } from "../../context/portfolioContext";
import * as api from "../../api";

vi.mock("../../api", () => ({
  getProjectById: vi.fn(),
  createContact: vi.fn(),
}));

const mockPersonalInfo = {
  name: "Aman Kumar",
  email: "aman@example.com",
  github: "https://github.com/amankr45",
  linkedin: "https://linkedin.com/in/amankr45",
  location: "Bengaluru, India",
};

const mockProjectResponse = {
  data: {
    id: 42,
    title: "Accessible Portfolio",
    code_name: "PROJECT_A11Y",
    description: "Accessible web architecture with WCAG 2.2 compliance.",
    technologies: ["React", "FastAPI"],
    highlights: ["WCAG 2.2 AA status messages"],
    github_url: "https://github.com/amankr45/portfolio",
    live_url: "https://example.com",
    status: "DEPLOYED",
    featured: true,
  },
};

const setClipboard = (clipboardValue) => {
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    writable: true,
    value: clipboardValue,
  });
};

beforeEach(() => {
  vi.clearAllMocks();
  window.scrollTo = vi.fn();
  window.history.pushState({}, "", "/");
  setClipboard({
    writeText: vi.fn().mockResolvedValue(undefined),
  });
});

afterEach(() => {
  vi.useRealTimers();
});

describe("LiveAnnouncer", () => {
  it("keeps a persistent polite status region mounted before and after updates", () => {
    const { rerender } = render(<LiveAnnouncer message="" />);

    const region = screen.getByRole("status");
    expect(region).toHaveAttribute("aria-live", "polite");
    expect(region).toHaveAttribute("aria-atomic", "true");
    expect(region).toHaveClass("sr-only");
    expect(region).toHaveTextContent("");

    rerender(<LiveAnnouncer message="Link copied to clipboard." />);
    expect(screen.getByRole("status")).toBe(region);
    expect(region).toHaveTextContent("Link copied to clipboard.");
  });

  it("mounts a persistent assertive alert region when politeness is assertive", () => {
    render(<LiveAnnouncer message="Form error" politeness="assertive" />);

    const alert = screen.getByRole("alert");
    expect(alert).toHaveAttribute("aria-live", "assertive");
    expect(alert).toHaveAttribute("aria-atomic", "true");
    expect(alert).toHaveClass("sr-only");
    expect(alert).toHaveTextContent("Form error");
  });
});

describe("LoadingStatus", () => {
  it("renders a polite status container with decorative loader bar hidden", () => {
    const { container } = render(<LoadingStatus label="LOADING_PROJECT_DATA" />);

    const status = screen.getByRole("status");
    expect(status).toHaveClass("loader");
    expect(status).toHaveAttribute("aria-live", "polite");
    expect(status).toHaveTextContent("LOADING_PROJECT_DATA");
    expect(container.querySelector(".loader-bar")).toHaveAttribute("aria-hidden", "true");
  });
});

describe("CopyButton", () => {
  it("announces success politely, marks decorative icons hidden, and preserves focus", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    setClipboard({ writeText });

    render(
      <CopyButton
        value="https://example.com/projects/42"
        idleLabel="COPY LINK"
        copiedLabel="COPIED!"
        idleIcon={<Copy size={15} />}
        copiedIcon={<Check size={15} />}
        successMessage="Project link copied to clipboard."
        errorMessage="Unable to copy project link."
        className="copy-link-btn"
        copiedClassName="copied"
      />
    );

    const statusRegion = screen.getByRole("status");
    expect(statusRegion).toHaveTextContent("");

    const button = screen.getByRole("button", { name: "COPY LINK" });
    const idleSvg = button.querySelector("svg");
    expect(idleSvg).toHaveAttribute("aria-hidden", "true");
    expect(idleSvg).toHaveAttribute("focusable", "false");

    button.focus();
    expect(document.activeElement).toBe(button);

    await act(async () => {
      fireEvent.click(button);
    });

    expect(writeText).toHaveBeenCalledWith("https://example.com/projects/42");
    expect(button).toHaveAccessibleName("COPIED!");
    expect(button).toHaveClass("copy-link-btn", "copied");
    expect(statusRegion).toHaveTextContent("Project link copied to clipboard.");
    expect(document.activeElement).toBe(button);

    const copiedSvg = button.querySelector("svg");
    expect(copiedSvg).toHaveAttribute("aria-hidden", "true");
    expect(copiedSvg).toHaveAttribute("focusable", "false");
  });

  it("never sets copied state or announces success when clipboard write rejects", async () => {
    const writeText = vi.fn().mockRejectedValue(new Error("Permission denied"));
    setClipboard({ writeText });

    render(
      <CopyButton
        value="https://example.com/projects/42"
        idleLabel="COPY LINK"
        copiedLabel="COPIED!"
        successMessage="Project link copied to clipboard."
        errorMessage="Unable to copy project link."
        className="copy-link-btn"
        copiedClassName="copied"
      />
    );

    const button = screen.getByRole("button", { name: "COPY LINK" });
    const statusRegion = screen.getByRole("status");
    button.focus();

    await act(async () => {
      fireEvent.click(button);
    });

    expect(button).toHaveAccessibleName("COPY LINK");
    expect(button).not.toHaveClass("copied");
    expect(statusRegion).toHaveTextContent("Unable to copy project link.");
    expect(document.activeElement).toBe(button);
  });

  it("announces error and never shows copied state when clipboard API is unavailable", async () => {
    setClipboard(undefined);

    render(
      <CopyButton
        value="aman@example.com"
        idleLabel="COPY_EMAIL"
        copiedLabel="COPIED"
        successMessage="Email copied."
        errorMessage="Clipboard unavailable."
        className="copy-email-btn"
      />
    );

    const button = screen.getByRole("button", { name: "COPY_EMAIL" });
    const statusRegion = screen.getByRole("status");

    await act(async () => {
      fireEvent.click(button);
    });

    expect(button).toHaveAccessibleName("COPY_EMAIL");
    expect(statusRegion).toHaveTextContent("Clipboard unavailable.");
  });

  it("clears pending status timers on unmount", async () => {
    vi.useFakeTimers();
    const clearTimeoutSpy = vi.spyOn(globalThis, "clearTimeout");

    const { unmount } = render(
      <CopyButton
        value="aman@example.com"
        idleLabel="COPY_EMAIL"
        copiedLabel="COPIED"
      />
    );

    const button = screen.getByRole("button", { name: "COPY_EMAIL" });
    await act(async () => {
      fireEvent.click(button);
      await Promise.resolve();
    });

    unmount();
    expect(clearTimeoutSpy).toHaveBeenCalled();
    clearTimeoutSpy.mockRestore();
  });
});

describe("ProjectDetail loading and copy status", () => {
  it("sets aria-busy during loading, removes it when loaded, and announces copy status", async () => {
    let resolveProject;
    api.getProjectById.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveProject = resolve;
        })
    );

    window.history.pushState({}, "", "/projects/42");

    render(
      <PortfolioContext.Provider value={{ data: { projectsData: [] } }}>
        <BrowserRouter>
          <Routes>
            <Route path="/projects/:id" element={<ProjectDetail />} />
          </Routes>
        </BrowserRouter>
      </PortfolioContext.Provider>
    );

    const loadingMain = screen.getByRole("main");
    expect(loadingMain).toHaveAttribute("aria-busy", "true");
    const loadingStatus = screen.getByRole("status");
    expect(loadingStatus).toHaveAttribute("aria-live", "polite");
    expect(loadingStatus).toHaveTextContent("LOADING_PROJECT_DATA");

    await act(async () => {
      resolveProject(mockProjectResponse);
    });

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "Accessible Portfolio" })).toBeInTheDocument();
    });

    const loadedMain = screen.getByRole("main");
    expect(loadedMain).not.toHaveAttribute("aria-busy");

    const copyBtn = screen.getByRole("button", { name: "COPY LINK" });
    copyBtn.focus();

    await act(async () => {
      fireEvent.click(copyBtn);
    });

    expect(copyBtn).toHaveAccessibleName("COPIED!");
    expect(screen.getByRole("status")).toHaveTextContent("Project link copied to clipboard.");
    expect(document.activeElement).toBe(copyBtn);
  });
});

describe("Contact copy controls and single-alert form validation", () => {
  it("exposes matching accessible name on .copy-email-btn without static aria-label", async () => {
    render(<Contact personalInfo={mockPersonalInfo} />);

    const copyEmailBtn = screen.getByRole("button", { name: "COPY_EMAIL" });
    expect(copyEmailBtn).not.toHaveAttribute("aria-label");
    copyEmailBtn.focus();

    await act(async () => {
      fireEvent.click(copyEmailBtn);
    });

    expect(copyEmailBtn).toHaveAccessibleName("COPIED");
    expect(document.activeElement).toBe(copyEmailBtn);

    const statusRegions = screen.getAllByRole("status");
    expect(
      statusRegions.some((node) => node.textContent.includes("Email address copied to clipboard."))
    ).toBe(true);
  });

  it("emits a single summary alert on validation failure and links per-field errors via aria-describedby", async () => {
    setClipboard(undefined);
    render(<Contact personalInfo={mockPersonalInfo} />);

    const submitBtn = screen.getByRole("button", { name: /Send Message/i });
    await act(async () => {
      fireEvent.click(submitBtn);
    });

    const alerts = screen.getAllByRole("alert");
    expect(alerts).toHaveLength(1);
    expect(alerts[0]).toHaveTextContent("Please fix the highlighted fields below.");

    const fieldErrorNodes = document.querySelectorAll("p.field-error");
    expect(fieldErrorNodes).toHaveLength(4);
    fieldErrorNodes.forEach((node) => {
      expect(node).not.toHaveAttribute("role", "alert");
    });

    const nameInput = screen.getByRole("textbox", { name: "Your Name" });
    const emailInput = screen.getByRole("textbox", { name: "Your Email" });
    const subjectInput = screen.getByRole("textbox", { name: "Subject" });
    const messageInput = screen.getByRole("textbox", { name: "Message" });

    expect(document.activeElement).toBe(nameInput);
    expect(nameInput).toHaveAttribute("aria-invalid", "true");
    expect(nameInput).toHaveAttribute("aria-describedby", "contact-name-error contact-name-hint");
    expect(emailInput).toHaveAttribute("aria-invalid", "true");
    expect(emailInput).toHaveAttribute("aria-describedby", "contact-email-error");
    expect(subjectInput).toHaveAttribute("aria-invalid", "true");
    expect(subjectInput).toHaveAttribute("aria-describedby", "contact-subject-error contact-subject-hint");
    expect(messageInput).toHaveAttribute("aria-invalid", "true");
    expect(messageInput).toHaveAttribute(
      "aria-describedby",
      "contact-message-error contact-message-hint contact-message-counter"
    );

    const bannerCopyBtn = screen.getByRole("button", { name: "Copy email" });
    bannerCopyBtn.focus();

    await act(async () => {
      fireEvent.click(bannerCopyBtn);
    });

    expect(bannerCopyBtn).toHaveAccessibleName("Copy email");
    expect(document.activeElement).toBe(bannerCopyBtn);
    const statusRegions = screen.getAllByRole("status");
    expect(
      statusRegions.some((node) => node.textContent.includes("Clipboard unavailable"))
    ).toBe(true);
  });
});
